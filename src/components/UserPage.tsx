import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import type { Settings } from '../types';
import { Settings as SettingsIcon, CheckCircle2, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';

const SETTINGS_ID = '00000000-0000-0000-0000-000000000000';

const UserPage: React.FC = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState(false);
  const [isVotingOpen, setIsVotingOpen] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    fetchSettings();
    
    // Subscribe to settings changes
    const settingsSubscription = supabase
      .channel('settings_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => {
        fetchSettings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(settingsSubscription);
    };
  }, []);

  // Check voting status and time range whenever settings change
  useEffect(() => {
    if (settings) {
      // 1. Check if voted
      const lastVoteTime = localStorage.getItem('last_vote_time');
      if (lastVoteTime) {
        const voteDate = new Date(lastVoteTime).getTime();
        const resetDate = new Date(settings.last_reset_at).getTime();
        setVoted(voteDate > resetDate);
      } else {
        setVoted(false);
      }

      // 2. Check if voting is open
      const checkVotingStatus = () => {
        if (!settings.is_active) {
          setIsVotingOpen(false);
          return;
        }

        // Get current time in UTC+8
        const now = new Date();
        
        const parseDate = (dateStr: string | null) => {
          if (!dateStr) return null;
          // Ensure the date string is treated as UTC+8 if it doesn't have timezone info
          // or correctly parsed if it comes from Supabase (usually UTC)
          const d = new Date(dateStr);
          return d.getTime();
        };

        const startTime = parseDate(settings.start_time);
        const endTime = parseDate(settings.end_time);
        const currentTime = now.getTime();

        if (startTime && currentTime < startTime) {
          setIsVotingOpen(false);
        } else if (endTime && currentTime > endTime) {
          setIsVotingOpen(false);
        } else {
          setIsVotingOpen(true);
        }
      };

      checkVotingStatus();
      const timer = setInterval(checkVotingStatus, 1000); // Re-check every second for time range
      return () => clearInterval(timer);
    }
  }, [settings]);

  const fetchSettings = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('settings')
      .select('*')
      .eq('id', SETTINGS_ID)
      .single();
    if (data) setSettings(data);
    setLoading(false);
  };

  const handleVote = async (buttonName: string) => {
    if (voted || !supabase) return;
    
    const { error } = await supabase
      .from('votes')
      .insert([{ button_name: buttonName }]);
    
    if (!error) {
      localStorage.setItem('last_vote_time', new Date().toISOString());
      setVoted(true);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
      <p className="text-gray-600">正在准备投票...</p>
    </div>
  );

  if (!settings) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4 text-center">
      <div className="bg-white p-8 rounded-xl shadow-md max-w-md">
        <h2 className="text-2xl font-bold text-red-600 mb-4">无法连接到投票系统</h2>
        <p className="text-gray-600 mb-6">请检查网络或联系管理员。</p>
        <Link to="/admin" className="text-blue-600 hover:underline">前往后台</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl text-center">
        <h1 className="text-4xl md:text-6xl font-black text-gray-900 mb-16 tracking-tight">
          {settings.title}
        </h1>

        {!isVotingOpen ? (
          <div className="bg-white p-12 rounded-3xl shadow-xl inline-block animate-in fade-in zoom-in duration-500">
            <Lock className="mx-auto text-gray-400 mb-4" size={80} />
            <h2 className="text-3xl font-bold text-gray-800 mb-2">当前没有投票</h2>
            <p className="text-gray-500">投票环节尚未开始或已结束。</p>
          </div>
        ) : voted ? (
          <div className="bg-white p-12 rounded-3xl shadow-xl inline-block animate-in fade-in zoom-in duration-500">
            <CheckCircle2 className="mx-auto text-green-500 mb-4" size={80} />
            <h2 className="text-3xl font-bold text-gray-800 mb-2">投票已提交</h2>
            <p className="text-gray-500">感谢您的参与，每人限投一票。</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {settings.buttons.map((btn, index) => (
              <button
                key={index}
                onClick={() => handleVote(btn.name)}
                style={{ backgroundColor: btn.color }}
                className="w-full py-10 rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center text-white text-3xl font-bold"
              >
                {btn.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserPage;
