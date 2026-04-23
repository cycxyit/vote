import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import type { Settings } from '../types';
import { BarChart3, Users } from 'lucide-react';

const SETTINGS_ID = '00000000-0000-0000-0000-000000000000';

const ResultsPage: React.FC = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [votesCount, setVotesCount] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) return;

    fetchData();

    // Subscribe to votes
    const votesSubscription = supabase
      .channel('votes_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => {
        fetchVotes();
      })
      .subscribe();

    // Subscribe to settings (in case title/buttons change)
    const settingsSubscription = supabase
      .channel('settings_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => {
        fetchSettings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(votesSubscription);
      supabase.removeChannel(settingsSubscription);
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchSettings(), fetchVotes()]);
    setLoading(false);
  };

  const fetchSettings = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('settings')
      .select('*')
      .eq('id', SETTINGS_ID)
      .single();
    if (data) setSettings(data);
  };

  const fetchVotes = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('votes')
      .select('button_name');
    
    if (data) {
      const counts = data.reduce((acc: Record<string, number>, vote) => {
        acc[vote.button_name] = (acc[vote.button_name] || 0) + 1;
        return acc;
      }, {});
      setVotesCount(counts);
    }
  };

  const totalVotes = Object.values(votesCount).reduce((a, b) => a + b, 0);

  if (loading) return <div className="min-h-screen flex items-center justify-center">正在加载实时统计...</div>;
  if (!settings) return <div className="min-h-screen flex items-center justify-center">无法获取数据</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8 flex flex-col items-center">
      <div className="w-full max-w-6xl">
        <div className="flex items-center justify-between mb-16 border-b border-gray-800 pb-8">
          <div>
            <h1 className="text-5xl font-black tracking-tighter mb-2">{settings.title}</h1>
            <p className="text-gray-400 text-xl flex items-center">
              <BarChart3 className="mr-2" /> 实时投票结果统计
            </p>
          </div>
          <div className="bg-gray-800 px-8 py-4 rounded-2xl text-center">
            <div className="text-gray-400 text-sm uppercase tracking-widest mb-1 font-bold">总计票数</div>
            <div className="text-5xl font-black text-blue-400 flex items-center justify-center">
              <Users className="mr-3" size={32} /> {totalVotes}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {settings.buttons.map((btn, index) => {
            const count = votesCount[btn.name] || 0;
            const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            
            return (
              <div key={index} className="bg-gray-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center relative overflow-hidden group">
                {/* Background Progress bar */}
                <div 
                  className="absolute bottom-0 left-0 w-full transition-all duration-1000 ease-out opacity-20"
                  style={{ height: `${percentage}%`, backgroundColor: btn.color }}
                />
                
                <h3 className="text-2xl font-bold mb-6 relative z-10">{btn.name}</h3>
                <div className="text-7xl font-black mb-4 relative z-10" style={{ color: btn.color }}>
                  {count}
                </div>
                <div className="text-2xl font-medium text-gray-400 relative z-10">
                  {percentage}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
