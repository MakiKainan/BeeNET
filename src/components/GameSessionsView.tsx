import { useState } from 'react';
import { GameSession, Toast } from '../types';

interface GameSessionsViewProps {
  gameSessions: GameSession[];
  searchQuery: string;
  onJoinSession: (id: string) => void;
  onOpenCreateMatch: () => void;
  onShowToast: (message: string, type?: Toast['type']) => void;
  onSelectSession: (session: GameSession) => void;
}

export default function GameSessionsView({
  gameSessions,
  searchQuery,
  onJoinSession,
  onOpenCreateMatch,
  onShowToast,
  onSelectSession
}: GameSessionsViewProps) {
  
  const [selectedSportFilter, setSelectedSportFilter] = useState('All');
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'joined'>('all');

  // Filter sessions based on search queries, active sub-tab, and sport selections
  const filteredSessions = gameSessions.filter((session) => {
    const matchSearch = 
      session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.hostName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchSport = 
      selectedSportFilter === 'All' || 
      session.sport.toLowerCase() === selectedSportFilter.toLowerCase();

    const matchSubTab = 
      activeSubTab === 'all' || 
      session.hasJoined;

    return matchSearch && matchSport && matchSubTab;
  });

  const sportsCarouselOpts = ['All', 'Futsal', 'Basketball', 'Badminton', 'Tennis', 'E-Sports', 'Running'];

  return (
    <div className="space-y-8 select-none text-left">
      
      {/* Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#181c20] tracking-tight font-display">
            Game Sessions
          </h2>
        </div>

        <button 
          onClick={onOpenCreateMatch}
          className="flex items-center gap-2 bg-[#fe6b00] hover:bg-[#fe6b00]/95 text-white px-6 py-3.5 rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer leading-none shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>Start a Match</span>
        </button>
      </section>

      {/* All / Joined toggle */}
      <div className="flex bg-[#e5e8ee] p-1 rounded-xl text-xs font-bold border border-[#c1c6d7]/10 w-fit">
        <button 
          onClick={() => setActiveSubTab('all')}
          className={`px-4 py-2 font-bold rounded-lg cursor-pointer transition-all ${
            activeSubTab === 'all' ? 'bg-white text-[#0059bb] shadow-2xs' : 'text-[#414754] hover:text-[#181c20]'
          }`}
        >
          All
        </button>
        <button 
          onClick={() => setActiveSubTab('joined')}
          className={`px-4 py-2 font-bold rounded-lg cursor-pointer transition-all ${
            activeSubTab === 'joined' ? 'bg-white text-[#0059bb] shadow-2xs' : 'text-[#414754] hover:text-[#181c20]'
          }`}
        >
          Joined
        </button>
      </div>

      {/* Sport filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 py-1.5 border-y border-[#c1c6d7]/15">
        <div className="flex gap-2.5 overflow-x-auto w-full pb-1.5 sm:pb-0 scrollbar-none">
          {sportsCarouselOpts.map((sport) => {
            const isSelected = selectedSportFilter === sport;
            return (
              <button
                key={sport}
                onClick={() => setSelectedSportFilter(sport)}
                className={`px-4.5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border cursor-pointer select-none leading-none ${
                  isSelected
                    ? 'bg-[#0059bb] text-white border-transparent shadow-xs scale-[1.03]'
                    : 'bg-[#f1f4f9] text-[#414754] border-[#c1c6d7]/20 hover:bg-[#ebeef3]'
                }`}
              >
                {sport === 'All' ? 'All Sports' : sport}
              </button>
            );
          })}
        </div>
      </div>

      {/* Session grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {filteredSessions.map((session) => {
          const isCapacityFull = session.playersJoined >= session.playersMax;
          const isUserJoined = session.hasJoined;

          return (
            <div 
              key={session.id}
              onClick={() => onSelectSession(session)}
              className="bg-white rounded-2xl border border-[#c1c6d7]/15 shadow-2xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-all group text-left cursor-pointer"
            >
              {/* Banner with cover */}
              <div className="relative h-44 overflow-hidden bg-slate-100">
                <img 
                  src={session.image} 
                  alt={session.title} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
                  referrerPolicy="no-referrer"
                />
                
                {/* Level status overlay tag */}
                <div className="absolute top-3.5 left-3.5 bg-[#fe6b00] px-3 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-sm select-none">
                  {session.level}
                </div>

                {/* Sport type overlay tag */}
                <div className="absolute top-3.5 right-3.5 bg-[#0059bb]/90 backdrop-blur-xs px-2.5 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider select-none">
                  {session.sport}
                </div>
              </div>

              {/* Session info */}
              <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                
                <div>
                  <h3 className="text-base font-extrabold text-[#181c20] font-display leading-tight group-hover:text-[#0059bb] transition-colors">{session.title}</h3>
                  
                  <p className="text-[11px] text-[#717786] font-semibold flex items-center gap-0.5 leading-none mt-1.5 mb-3.5">
                    <span className="material-symbols-outlined text-xs leading-none">location_on</span>
                    <span className="truncate">{session.location}</span>
                  </p>

                  {/* Time & lineup */}
                  <div className="flex justify-between items-center py-2.5 px-3.5 bg-[#f1f4f9] rounded-xl text-xs font-semibold border border-[#c1c6d7]/10">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-[#717786] uppercase tracking-wider">Time Slot</span>
                      <span className="font-bold text-[#181c20] mt-0.5">{session.time}</span>
                    </div>

                    <div className="w-px h-6 bg-[#c1c6d7]/35"></div>

                    <div className="flex flex-col text-right">
                      <span className="text-[10px] text-[#717786] uppercase tracking-wider">Lineup</span>
                      <span className={`font-black mt-0.5 ${isCapacityFull ? 'text-[#fe6b00]' : 'text-[#0059bb]'}`}>
                        {session.playersJoined}/{session.playersMax} Joined
                      </span>
                    </div>
                  </div>
                </div>

                {/* Host & join */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#f1f4f9]">
                    <div className="flex items-center gap-2.5">
                      <img 
                        src={session.hostAvatar} 
                        alt={session.hostName} 
                        className="w-8 h-8 rounded-full object-cover border shadow-2xs"
                        referrerPolicy="no-referrer"
                      />
                      <p className="text-xs font-bold text-[#181c20] leading-none">{session.hostName}</p>
                    </div>
                  </div>


                  {/* Join button */}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onJoinSession(session.id);
                      onShowToast(
                        isUserJoined 
                          ? `Left "${session.title}".`
                          : `Joined "${session.title}".`,
                        isUserJoined ? 'info' : 'success'
                      );
                    }}
                    disabled={isCapacityFull && !isUserJoined}
                    className={`w-full py-3 rounded-xl font-bold text-xs shadow-2xs transition-all tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer active:scale-97 ${
                      isUserJoined
                        ? 'bg-[#e0e3e8] hover:bg-[#d7dadf] text-[#414754]'
                        : isCapacityFull
                        ? 'bg-[#d7dadf] text-[#717786] cursor-not-allowed'
                        : 'bg-[#0059bb] hover:bg-[#0070ea] text-white'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm font-bold">
                      {isUserJoined ? 'check_circle' : isCapacityFull ? 'block' : 'sports_handball'}
                    </span>
                    <span>{isUserJoined ? 'Leave Lineup' : isCapacityFull ? 'Lineup Full' : 'Join Session'}</span>
                  </button>
                </div>

              </div>
            </div>
          );
        })}


      </div>

      {filteredSessions.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-[#c1c6d7]/35 p-8">
          <span className="material-symbols-outlined text-[#717786] text-5xl mb-2">sports_basketball</span>
          <p className="text-base font-bold text-[#181c20]">
            {activeSubTab === 'joined' ? "You haven't joined any sessions yet." : 'No sessions found.'}
          </p>
        </div>
      )}

    </div>
  );
}
