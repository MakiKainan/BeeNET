import { useState, useEffect, useCallback } from 'react';
import { UserProfile, ForumPost, Facility, GameSession, Task, ScheduleItem, Toast } from './types';
import { INITIAL_FACILITIES } from './store';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardView from './components/DashboardView';
import ForumView from './components/ForumView';
import FacilityBookingView from './components/FacilityBookingView';
import GameSessionsView from './components/GameSessionsView';
import ScheduleView from './components/ScheduleView';
import ToastContainer from './components/Toast';
import LoginPage from './components/LoginPage';

import {
  StartMatchModal,
  StartDiscussionModal,
  ForumDetailModal,
  FacilityBookModal,
  SessionDetailModal
} from './components/Modals';

import { pb } from './pocketbase';

const BANNER_KEY = 'beenet_campaign_banner_v2';

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [activeUser, setActiveUser] = useState<UserProfile | null>(() => {
    return pb.authStore.model ? (pb.authStore.model as any) : null;
  });

  const [campaignBanner, setCampaignBanner] = useState(() => {
    const saved = localStorage.getItem(BANNER_KEY);
    return saved ? JSON.parse(saved) : {
      title: 'Rector Cup 2026',
      subtitle: 'Team registration opens next month.',
      image: 'https://images.unsplash.com/photo-1544698310-74ea9d1c8258?w=1200&auto=format&fit=crop'
    };
  });

  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [gameSessions, setGameSessions] = useState<GameSession[]>([]);
  const [facilities] = useState<Facility[]>(INITIAL_FACILITIES);
  const [todoList, setTodoList] = useState<Task[]>([]);
  const [scheduleList, setScheduleList] = useState<ScheduleItem[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [isMatchModalOpen, setIsMatchModalOpen] = useState<boolean>(false);
  const [isDiscussionModalOpen, setIsDiscussionModalOpen] = useState<boolean>(false);
  const [selectedForumPost, setSelectedForumPost] = useState<ForumPost | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [selectedGameSession, setSelectedGameSession] = useState<GameSession | null>(null);
  const [defaultMatchLocation, setDefaultMatchLocation] = useState<string>('');

  const showToast = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Load user data on activeUser changes
  useEffect(() => {
    if (!activeUser) return;

    const loadData = async () => {
      try {
        // Fetch forum posts
        const posts = await pb.collection('forum_posts').getFullList({ sort: '-created' });
        setForumPosts(posts.map(p => ({
          id: p.id,
          author: p.author,
          avatar: p.avatar,
          timeAgo: p.timeAgo,
          category: p.category,
          title: p.title,
          body: p.body,
          image: p.image,
          replies: p.replies,
          upvotes: p.upvotes,
          tag: p.tag,
          comments: p.comments || []
        })));

        // Fetch game sessions
        const sessions = await pb.collection('game_sessions').getFullList({ sort: '-created' });
        setGameSessions(sessions.map(s => ({
          id: s.id,
          title: s.title,
          location: s.location,
          time: s.time,
          playersJoined: s.playersJoined,
          playersMax: s.playersMax,
          sport: s.sport,
          level: s.level,
          hostName: s.hostName,
          hostAvatar: s.hostAvatar,
          hostId: s.hostId,
          image: s.image
        })));

        // Fetch tasks
        const tasks = await pb.collection('tasks').getFullList({
          filter: `userId = "${activeUser.id}"`,
          sort: '-created'
        });
        setTodoList(tasks.map(t => ({
          id: t.id,
          title: t.title,
          time: t.time,
          completed: t.completed,
          isYesterday: t.isYesterday
        })));

        // Fetch schedules
        const schedules = await pb.collection('schedules').getFullList({
          filter: `userId = "${activeUser.id}"`,
          sort: 'day'
        });
        setScheduleList(schedules.map(s => ({
          id: s.id,
          day: s.day,
          month: s.month,
          year: s.year,
          title: s.title,
          location: s.location,
          color: s.color as any,
          time: s.time
        })));
      } catch (err) {
        console.error("Failed to load user-specific data from PocketBase", err);
      }
    };

    loadData();
  }, [activeUser]);

  const handleUpdateCampaign = (title: string, subtitle: string, image: string) => {
    const updated = { title, subtitle, image };
    setCampaignBanner(updated);
    localStorage.setItem(BANNER_KEY, JSON.stringify(updated));
    showToast('Banner updated.', 'success');
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await pb.collection('forum_posts').delete(postId);
      setForumPosts(prev => prev.filter(p => p.id !== postId));
      showToast('Post deleted.', 'success');
    } catch (err) {
      console.error("Failed to delete post", err);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await pb.collection('game_sessions').delete(sessionId);
      setGameSessions(prev => prev.filter(s => s.id !== sessionId));

      const schedules = await pb.collection('schedules').getList(1, 100, {
        filter: `userId = "${activeUser.id}"`
      });
      for (const s of schedules.items) {
        if (s.id === `sch_sess_${sessionId}`) {
          await pb.collection('schedules').delete(s.id);
        }
      }
      setScheduleList(prev => prev.filter(s => s.id !== `sch_sess_${sessionId}`));

      const tasks = await pb.collection('tasks').getList(1, 100, {
        filter: `userId = "${activeUser.id}"`
      });
      for (const t of tasks.items) {
        if (t.id === `task_sess_${sessionId}`) {
          await pb.collection('tasks').delete(t.id);
        }
      }
      setTodoList(prev => prev.filter(t => t.id !== `task_sess_${sessionId}`));

      showToast('Session deleted.', 'success');
    } catch (err) {
      console.error("Failed to delete session", err);
    }
  };

  const handleRegister = () => {
    showToast('Account created. You can log in now.', 'success');
  };

  const handleLogin = () => {
    const foundUser = pb.authStore.model ? (pb.authStore.model as any) : null;
    if (foundUser) {
      setActiveUser(foundUser);
      showToast(`Welcome back, ${foundUser.name.split(' ')[0]}.`, 'success');
      
      if (foundUser.department === 'Computer Science') {
        setCurrentTab('schedule');
      } else if (foundUser.department === 'Moderator') {
        setCurrentTab('sessions');
      } else {
        setCurrentTab('dashboard');
      }
    }
  };

  const handleLogout = () => {
    pb.authStore.clear();
    setActiveUser(null);
    showToast('Logged out.', 'info');
  };

  // FORUM ACTIONS
  const handleVotePost = async (postId: string, direction: 'up' | 'down') => {
    let upvoteChange = 0;
    let post = forumPosts.find(p => p.id === postId);
    if (!post) return;

    let currentVote = post.voted;
    if (direction === 'up') {
      if (currentVote === 'up') { upvoteChange = -1; currentVote = null; }
      else { upvoteChange = currentVote === 'down' ? 2 : 1; currentVote = 'up'; }
    } else {
      if (currentVote === 'down') { upvoteChange = 1; currentVote = null; }
      else { upvoteChange = currentVote === 'up' ? -2 : -1; currentVote = 'down'; }
    }

    const updatedVotes = post.upvotes + upvoteChange;

    try {
      await pb.collection('forum_posts').update(postId, {
        upvotes: updatedVotes
      });

      setForumPosts(prevPosts =>
        prevPosts.map(p => {
          if (p.id !== postId) return p;
          const updated = { ...p, upvotes: updatedVotes, voted: currentVote };
          if (selectedForumPost?.id === postId) setSelectedForumPost(updated);
          return updated;
        })
      );
    } catch (err) {
      console.error("Failed to vote post", err);
    }
  };

  const handlePostComment = async (postId: string, commentText: string) => {
    const newComment = {
      id: `com_${Date.now()}`,
      author: activeUser.name,
      avatar: activeUser.avatar,
      timeAgo: 'Just now',
      body: commentText
    };

    const post = forumPosts.find(p => p.id === postId);
    if (!post) return;

    const updatedComments = [...post.comments, newComment];

    try {
      await pb.collection('forum_posts').update(postId, {
        replies: post.replies + 1,
        comments: updatedComments
      });
      
      setForumPosts(prevPosts =>
        prevPosts.map(p => {
          if (p.id !== postId) return p;
          const updated = { ...p, replies: p.replies + 1, comments: updatedComments };
          if (selectedForumPost?.id === postId) setSelectedForumPost(updated);
          return updated;
        })
      );
    } catch (err) {
      console.error("Failed to post comment", err);
    }
  };

  const handleCreateThread = async (newPostData: Partial<ForumPost>) => {
    const newPost = {
      author: activeUser.name,
      avatar: activeUser.avatar,
      timeAgo: 'Just now',
      category: newPostData.category || 'Hobby Talks',
      tag: newPostData.tag || 'RANDOM',
      title: newPostData.title || '',
      body: newPostData.body || '',
      image: newPostData.image || '',
      replies: 0,
      upvotes: 1,
      comments: []
    };
    
    try {
      const record = await pb.collection('forum_posts').create(newPost);
      setForumPosts([record as any, ...forumPosts]);
    } catch (err) {
      console.error("Failed to create thread", err);
    }
  };

  // GAME SESSION ACTIONS
  const handleJoinSession = async (sessionId: string) => {
    const now = new Date();
    const todayDay = String(now.getDate()).padStart(2, '0');
    const todayMonth = String(now.getMonth() + 1).padStart(2, '0');
    const todayYear = String(now.getFullYear());

    const sess = gameSessions.find(s => s.id === sessionId);
    if (!sess) return;

    const alreadyJoined = sess.hasJoined;
    const updatedPlayersJoined = alreadyJoined ? sess.playersJoined - 1 : sess.playersJoined + 1;

    try {
      await pb.collection('game_sessions').update(sessionId, {
        playersJoined: updatedPlayersJoined
      });

      setGameSessions(prevSessions =>
        prevSessions.map(s => {
          if (s.id !== sessionId) return s;
          return { ...s, playersJoined: updatedPlayersJoined, hasJoined: !alreadyJoined };
        })
      );

      if (!alreadyJoined) {
        const scheduleRecord = await pb.collection('schedules').create({
          day: todayDay,
          month: todayMonth,
          year: todayYear,
          title: sess.title,
          location: sess.location,
          color: 'success',
          time: sess.time,
          userId: activeUser.id
        });
        setScheduleList(prev => [...prev, scheduleRecord as any]);

        const taskRecord = await pb.collection('tasks').create({
          title: `${sess.title} (${sess.sport})`,
          time: sess.time,
          completed: false,
          isYesterday: false,
          userId: activeUser.id
        });
        setTodoList(prev => [taskRecord as any, ...prev]);
      } else {
        const schedules = await pb.collection('schedules').getList(1, 1, {
          filter: `userId = "${activeUser.id}" && title = "${sess.title}"`
        });
        if (schedules.items.length > 0) {
          await pb.collection('schedules').delete(schedules.items[0].id);
          setScheduleList(prev => prev.filter(s => s.id !== schedules.items[0].id));
        }

        const tasks = await pb.collection('tasks').getList(1, 1, {
          filter: `userId = "${activeUser.id}" && title = "${sess.title} (${sess.sport})"`
        });
        if (tasks.items.length > 0) {
          await pb.collection('tasks').delete(tasks.items[0].id);
          setTodoList(prev => prev.filter(t => t.id !== tasks.items[0].id));
        }
      }
    } catch (err) {
      console.error("Failed to join session", err);
    }
  };

  const handleCreateMatch = async (newMatchData: Partial<GameSession>) => {
    const now = new Date();
    const todayDay = String(now.getDate()).padStart(2, '0');
    const todayMonth = String(now.getMonth() + 1).padStart(2, '0');
    const todayYear = String(now.getFullYear());

    const newMatch = {
      title: newMatchData.title || '',
      location: newMatchData.location || '',
      time: newMatchData.time || '17:00 - 18:30',
      playersJoined: 1,
      playersMax: newMatchData.playersMax || 10,
      sport: newMatchData.sport || 'Futsal',
      level: newMatchData.level || 'Casual',
      hostName: activeUser.name,
      hostAvatar: activeUser.avatar,
      hostId: newMatchData.hostId || '2802522304',
      image: newMatchData.image || "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS23UukNLYQRULFRNJKCbqe-sJCSwt3mTl5Sw&s"
    };

    try {
      const matchRecord = await pb.collection('game_sessions').create(newMatch);
      setGameSessions([matchRecord as any, ...gameSessions]);

      const scheduleRecord = await pb.collection('schedules').create({
        day: todayDay,
        month: todayMonth,
        year: todayYear,
        title: matchRecord.title,
        location: matchRecord.location,
        color: 'primary',
        time: matchRecord.time,
        userId: activeUser.id
      });
      setScheduleList(prev => [...prev, scheduleRecord as any]);

      const taskRecord = await pb.collection('tasks').create({
        title: `${matchRecord.title} [Hosted]`,
        time: matchRecord.time,
        completed: false,
        isYesterday: false,
        userId: activeUser.id
      });
      setTodoList(prev => [taskRecord as any, ...prev]);

      showToast(`"${matchRecord.title}" created and added to your schedule.`, 'success');
    } catch (err) {
      console.error("Failed to host match", err);
    }
  };

  // FACILITY RESERVATIONS
  const handleConfirmBooking = async (facId: string, day: string, month: string, year: string, time: string, titleName: string) => {
    try {
      const facilityName = facilities.find(f => f.id === facId)?.title || 'Campus Facility';
      
      const scheduleRecord = await pb.collection('schedules').create({
        day,
        month,
        year,
        title: `Booked: ${titleName}`,
        location: facilityName,
        color: 'secondary',
        time,
        userId: activeUser.id
      });
      setScheduleList(prev => [...prev, scheduleRecord as any]);

      const taskRecord = await pb.collection('tasks').create({
        title: `Attend ${titleName} reservation`,
        time,
        completed: false,
        isYesterday: false,
        userId: activeUser.id
      });
      setTodoList(prev => [taskRecord as any, ...prev]);

      showToast(`Booked for ${day}/${month}, ${time}.`, 'success');

      const bookedFac = facilities.find(f => f.id === facId);
      if (bookedFac) {
        setDefaultMatchLocation(bookedFac.title);
        setTimeout(() => {
          setIsMatchModalOpen(true);
        }, 500);
      }
    } catch (err) {
      console.error("Failed to confirm booking", err);
    }
  };

  // TASK OPERATIONS
  const handleToggleTodo = async (id: string) => {
    const task = todoList.find(t => t.id === id);
    if (!task) return;

    try {
      await pb.collection('tasks').update(id, {
        completed: !task.completed
      });

      setTodoList(prev =>
        prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
      );
    } catch (err) {
      console.error("Failed to toggle task", err);
    }
  };

  const handleAddTodo = async (title: string, time: string) => {
    try {
      const record = await pb.collection('tasks').create({
        title,
        time,
        completed: false,
        isYesterday: false,
        userId: activeUser.id
      });
      setTodoList([record as any, ...todoList]);
    } catch (err) {
      console.error("Failed to add task", err);
    }
  };

  if (!activeUser) {
    return (
      <div className="min-h-screen bg-[#f7f9ff]">
        <LoginPage onLogin={handleLogin} onRegister={handleRegister} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  const renderTabContent = () => {
    switch (currentTab) {
      case 'dashboard':
        return (
          <DashboardView
            activeUser={activeUser}
            forumPosts={forumPosts}
            gameSessions={gameSessions}
            todoList={todoList}
            onToggleTodo={handleToggleTodo}
            onAddTodo={handleAddTodo}
            onJoinSession={handleJoinSession}
            onNavigateToTab={(tab) => setCurrentTab(tab)}
            onSelectPost={(post) => setSelectedForumPost(post)}
            onShowToast={showToast}
            onSelectSession={(session) => setSelectedGameSession(session)}
            campaignBanner={campaignBanner}
            onUpdateCampaign={handleUpdateCampaign}
          />
        );
      case 'forum':
        return (
          <ForumView
            activeUser={activeUser}
            forumPosts={forumPosts}
            searchQuery={searchQuery}
            onSelectPost={(post) => setSelectedForumPost(post)}
            onOpenCreateDiscussion={() => setIsDiscussionModalOpen(true)}
            onVotePost={handleVotePost}
            onDeletePost={handleDeletePost}
          />
        );
      case 'facilities':
        return (
          <FacilityBookingView
            facilities={facilities}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onBookNow={(fac) => setSelectedFacility(fac)}
          />
        );
      case 'sessions':
        return (
          <GameSessionsView
            gameSessions={gameSessions}
            searchQuery={searchQuery}
            onJoinSession={handleJoinSession}
            onOpenCreateMatch={() => setIsMatchModalOpen(true)}
            onShowToast={showToast}
            onSelectSession={(session) => setSelectedGameSession(session)}
          />
        );
      case 'schedule':
        return (
          <ScheduleView scheduleList={scheduleList} />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex bg-[#f7f9ff] text-[#181c20] font-sans min-h-screen">
      <Sidebar
        currentTab={currentTab}
        onTabChange={(tab) => { setCurrentTab(tab); setSearchQuery(''); }}
        onStartMatch={() => setIsMatchModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
        onLogout={handleLogout}
      />

      <div className="flex-grow flex flex-col md:pl-64 min-h-screen">
        <Header
          activeUser={activeUser}
          onMenuTrigger={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto pb-24 md:pb-12 bg-[#f7f9ff]">
          {renderTabContent()}

          <footer className="mt-16 border-t border-[#c1c6d7]/20 py-8 text-[#717786] text-xs select-none">
            <span className="font-extrabold text-[#0059bb] font-display">BeeNET</span> © 2026 Group 12
          </footer>
        </main>

        <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-xl border-t border-[#c1c6d7]/30 py-3.5 px-4 flex justify-between items-center z-40 shadow-md">
          {[
            { id: 'dashboard', label: 'Home', icon: 'dashboard' },
            { id: 'facilities', label: 'Facilities', icon: 'stadium' },
            { id: 'sessions', label: 'Sessions', icon: 'sports_kabaddi' },
            { id: 'forum', label: 'Forum', icon: 'forum' },
            { id: 'schedule', label: 'Schedule', icon: 'calendar_month' },
          ].map(t => (
            <button key={t.id} onClick={() => { setCurrentTab(t.id); setSearchQuery(''); }} className={`flex flex-col items-center gap-1 ${currentTab === t.id ? 'text-[#0059bb]' : 'text-[#717786]'}`}>
              <span className="material-symbols-outlined text-[22px]">{t.icon}</span>
              <span className="text-[10px] font-bold">{t.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <StartMatchModal
        isOpen={isMatchModalOpen}
        onClose={() => {
          setIsMatchModalOpen(false);
          setDefaultMatchLocation('');
        }}
        activeUser={activeUser}
        onCreateMatch={handleCreateMatch}
        facilities={facilities}
        defaultLocation={defaultMatchLocation}
      />
      <StartDiscussionModal
        isOpen={isDiscussionModalOpen}
        onClose={() => setIsDiscussionModalOpen(false)}
        activeUser={activeUser}
        onCreateThread={handleCreateThread}
      />
      <ForumDetailModal
        post={selectedForumPost}
        isOpen={selectedForumPost !== null}
        onClose={() => setSelectedForumPost(null)}
        onPostComment={handlePostComment}
        onVotePost={handleVotePost}
      />
      <FacilityBookModal
        facility={selectedFacility}
        isOpen={selectedFacility !== null}
        onClose={() => setSelectedFacility(null)}
        onConfirmBooking={handleConfirmBooking}
      />
      <SessionDetailModal
        session={selectedGameSession}
        isOpen={selectedGameSession !== null}
        onClose={() => setSelectedGameSession(null)}
        activeUser={activeUser}
        onJoinSession={handleJoinSession}
        onShowToast={showToast}
        onDeleteSession={handleDeleteSession}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
