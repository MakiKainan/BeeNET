import { useState } from 'react';
import { ForumPost, UserProfile } from '../types';

interface ForumViewProps {
  activeUser: UserProfile;
  forumPosts: ForumPost[];
  searchQuery: string;
  onSelectPost: (post: ForumPost) => void;
  onOpenCreateDiscussion: () => void;
  onVotePost: (postId: string, direction: 'up' | 'down') => void;
  onDeletePost?: (postId: string) => void;
}

const CATEGORIES = ['All', 'Hobby Talks', 'Training Tips'] as const;

export default function ForumView({
  activeUser,
  forumPosts,
  searchQuery,
  onSelectPost,
  onOpenCreateDiscussion,
  onVotePost,
  onDeletePost
}: ForumViewProps) {
  
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [forumSort, setForumSort] = useState<'Latest' | 'Popular'>('Latest');

  // Filter posts based on search query, selected board category
  const filteredPosts = forumPosts
    .filter((post) => {
      const matchSearch = 
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.author.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchCat = selectedCategory === 'All' || post.category === selectedCategory;
      
      return matchSearch && matchCat;
    })
    .sort((a, b) => (forumSort === 'Popular' ? b.upvotes - a.upvotes : 0));

  return (
    <div className="space-y-8 select-none text-left">
      
      {/* Header Area */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#181c20] tracking-tight font-display">
            Forum
          </h2>
        </div>
        
        <button 
          onClick={onOpenCreateDiscussion}
          className="bg-[#a04100] hover:bg-[#a04100]/90 text-white font-bold px-6 py-3.5 rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer text-sm font-display select-none"
        >
          <span className="material-symbols-outlined text-[18px]">add_comment</span>
          Start Discussion
        </button>
      </section>

      <div className="space-y-4">
        <div className="flex justify-between items-center gap-3 flex-wrap mb-4">
          <div className="flex bg-[#e5e8ee] p-1 rounded-full border border-[#c1c6d7]/10">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  selectedCategory === cat ? 'bg-white text-[#181c20] shadow-2xs' : 'text-[#414754] hover:text-[#181c20]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          
          <div className="flex bg-[#e5e8ee] p-1 rounded-full border border-[#c1c6d7]/10">
            <button 
              onClick={() => setForumSort('Latest')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                forumSort === 'Latest' ? 'bg-white text-[#181c20] shadow-2xs' : 'text-[#414754] hover:text-[#181c20]'
              }`}
            >
              Latest
            </button>
            <button 
              onClick={() => setForumSort('Popular')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                forumSort === 'Popular' ? 'bg-white text-[#181c20] shadow-2xs' : 'text-[#414754] hover:text-[#181c20]'
              }`}
            >
              Popular
            </button>
          </div>
        </div>

        {filteredPosts.length > 0 ? (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <div 
                key={post.id}
                className="bg-white p-5 rounded-2xl border border-[#c1c6d7]/20 hover:border-[#0059bb]/35 transition-all shadow-2xs flex gap-5 group cursor-pointer text-left"
              >
                {/* Upvote side widget */}
                <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onVotePost(post.id, 'up');
                    }}
                    className={`material-symbols-outlined text-[20px] transition-colors rounded-full p-1 cursor-pointer ${
                      post.voted === 'up' ? 'text-[#0059bb] bg-[#f1f4f9] font-bold' : 'text-[#717786] hover:text-[#0059bb]'
                    }`}
                  >
                    expand_less
                  </button>
                  <span className="text-xs font-bold text-[#181c20]">{post.upvotes}</span>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onVotePost(post.id, 'down');
                    }}
                    className={`material-symbols-outlined text-[20px] transition-colors rounded-full p-1 cursor-pointer ${
                      post.voted === 'down' ? 'text-[#ba1a1a] bg-[#f1f4f9] font-bold' : 'text-[#717786] hover:text-[#ba1a1a]'
                    }`}
                  >
                    expand_more
                  </button>
                </div>

                {/* Post details */}
                <div className="flex-grow space-y-2.5" onClick={() => onSelectPost(post)}>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-[#ebeef3] shrink-0 border">
                      <img src={post.avatar} alt={post.author} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <span className="text-xs font-bold text-[#414754]">{post.author}</span>
                    <span className="text-[10px] text-[#717786]">{post.timeAgo}</span>
                    <div className="ml-auto flex items-center gap-1.5">
                      {activeUser.department === 'Admin' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm('Are you sure you want to delete this forum post?')) {
                              onDeletePost?.(post.id);
                            }
                          }}
                          className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 flex items-center justify-center cursor-pointer transition-colors z-20 border-none bg-transparent"
                          title="Delete Post"
                        >
                          <span className="material-symbols-outlined text-sm leading-none">delete</span>
                        </button>
                      )}
                      <span className="bg-[#f1f4f9] text-[#717786] px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider">
                        {post.tag}
                      </span>
                    </div>
                  </div>

                  <h4 className="text-base font-bold text-[#181c20] group-hover:text-[#0059bb] transition-colors line-clamp-2">
                    {post.title}
                  </h4>

                  <p className="text-xs text-[#575e71] line-clamp-3 leading-relaxed">
                    {post.body}
                  </p>

                  {/* Image thumbnail previews */}
                  {post.image && (
                    <div className="h-40 rounded-xl overflow-hidden mt-3 max-w-lg bg-[#ebeef3]">
                      <img src={post.image} alt="Preview attachment" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="flex items-center gap-5 pt-3 border-t border-[#f1f4f9] text-xs font-semibold text-[#717786]">
                    <div className="flex items-center gap-1.5 hover:text-[#0059bb] transition-colors">
                      <span className="material-symbols-outlined text-[18px]">chat_bubble</span>
                      <span>{post.comments.length} {post.comments.length === 1 ? 'reply' : 'replies'}</span>
                    </div>
                  </div>

                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#c1c6d7]/30 p-8">
            <span className="material-symbols-outlined text-[#717786] text-4xl mb-2">upcoming</span>
            <p className="text-sm text-[#414754] font-bold">No posts here yet.</p>
          </div>
        )}
      </div>

    </div>
  );
}
