import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import type { Settings, ButtonConfig } from '../types';
import { Plus, Trash2, Save, RotateCcw, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const SETTINGS_ID = '00000000-0000-0000-0000-000000000000';

const AdminPage: React.FC = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (supabase) {
      fetchSettings();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchSettings = async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('id', SETTINGS_ID)
      .single();

    if (error) {
      console.error('Error fetching settings:', error);
      // If not found, create default
      if (error.code === 'PGRST116') {
        const defaultSettings = {
          id: SETTINGS_ID,
          title: '国会投票',
          buttons: [
            { name: '赞成', color: '#10b981' },
            { name: '反对', color: '#ef4444' },
            { name: '弃权', color: '#6b7280' }
          ]
        };
        const { data: newData } = await supabase.from('settings').insert([defaultSettings]).select().single();
        if (newData) setSettings(newData);
      }
    } else {
      setSettings(data);
    }
    setLoading(false);
  };

  const handleAddButton = () => {
    if (!settings) return;
    setSettings({
      ...settings,
      buttons: [...settings.buttons, { name: '新按钮', color: '#3b82f6' }]
    });
  };

  const handleRemoveButton = (index: number) => {
    if (!settings) return;
    const newButtons = [...settings.buttons];
    newButtons.splice(index, 1);
    setSettings({ ...settings, buttons: newButtons });
  };

  const handleButtonChange = (index: number, field: keyof ButtonConfig, value: string) => {
    if (!settings) return;
    const newButtons = [...settings.buttons];
    newButtons[index] = { ...newButtons[index], [field]: value };
    setSettings({ ...settings, buttons: newButtons });
  };

  const handleSave = async () => {
    if (!settings || !supabase) return;
    setSaving(true);
    const { error } = await supabase
      .from('settings')
      .upsert(settings);
    
    if (error) alert('保存失败: ' + error.message);
    else alert('保存成功！');
    setSaving(false);
  };

  const handleResetVotes = async () => {
    if (!confirm('确定要清空所有投票数据吗？') || !supabase) return;
    setResetting(true);
    
    // 1. Delete all votes
    const { error: deleteError } = await supabase
      .from('votes')
      .delete()
      .neq('id', 0);
    
    if (deleteError) {
      alert('重置投票失败: ' + deleteError.message);
      setResetting(false);
      return;
    }

    // 2. Update last_reset_at in settings to invalidate local votes
    const { error: settingsError } = await supabase
      .from('settings')
      .update({ last_reset_at: new Date().toISOString() })
      .eq('id', SETTINGS_ID);

    if (settingsError) alert('更新重置时间失败: ' + settingsError.message);
    else alert('投票已成功重置！用户现在可以重新投票。');
    
    setResetting(false);
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
      <p className="text-gray-600">正在获取配置...</p>
    </div>
  );

  if (!settings) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4 text-center">
      <div className="bg-white p-8 rounded-xl shadow-md max-w-md">
        <h2 className="text-2xl font-bold text-red-600 mb-4">连接失败</h2>
        <p className="text-gray-600 mb-6">
          无法连接到 Supabase。请检查您的 <code className="bg-gray-100 px-1 rounded">.env</code> 文件配置。
        </p>
        <button 
          onClick={() => window.location.reload()}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          重试
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white shadow-lg rounded-xl mt-10">
      <div className="flex items-center justify-between mb-8">
        <Link to="/" className="flex items-center text-gray-600 hover:text-blue-600">
          <ArrowLeft size={20} className="mr-1" /> 返回投票页
        </Link>
        <h1 className="text-2xl font-bold text-gray-800">管理员设置</h1>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">投票标题</label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
            value={settings.title}
            onChange={(e) => setSettings({ ...settings, title: e.target.value })}
          />
        </div>

        <div className="bg-blue-50 p-4 rounded-lg space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-blue-800">启用投票环节</label>
            <button
              onClick={() => setSettings({ ...settings, is_active: !settings.is_active })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                settings.is_active ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.is_active ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-blue-700 mb-1">开始时间 (北京时间 UTC+8)</label>
              <input
                type="datetime-local"
                className="w-full p-2 border border-blue-200 rounded text-sm bg-white"
                value={settings.start_time ? settings.start_time.slice(0, 16).replace(' ', 'T') : ''}
                onChange={(e) => setSettings({ ...settings, start_time: e.target.value ? `${e.target.value}:00+08:00` : null })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-700 mb-1">结束时间 (北京时间 UTC+8)</label>
              <input
                type="datetime-local"
                className="w-full p-2 border border-blue-200 rounded text-sm bg-white"
                value={settings.end_time ? settings.end_time.slice(0, 16).replace(' ', 'T') : ''}
                onChange={(e) => setSettings({ ...settings, end_time: e.target.value ? `${e.target.value}:00+08:00` : null })}
              />
            </div>
          </div>
          <p className="text-xs text-blue-600 italic">注：如果不设置时间，则仅由上方开关控制。</p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">投票按钮配置</label>
            <button
              onClick={handleAddButton}
              className="flex items-center text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100"
            >
              <Plus size={14} className="mr-1" /> 添加按钮
            </button>
          </div>
          
          <div className="space-y-3">
            {settings.buttons.map((btn, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <input
                  type="text"
                  className="flex-1 p-2 border border-gray-300 rounded-md text-sm"
                  value={btn.name}
                  onChange={(e) => handleButtonChange(index, 'name', e.target.value)}
                  placeholder="按钮名称"
                />
                <input
                  type="color"
                  className="w-12 h-9 p-1 border border-gray-300 rounded-md cursor-pointer"
                  value={btn.color}
                  onChange={(e) => handleButtonChange(index, 'color', e.target.value)}
                />
                <button
                  onClick={() => handleRemoveButton(index)}
                  className="text-red-500 hover:bg-red-50 p-2 rounded"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-gray-100 flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-blue-300 transition-colors"
          >
            <Save size={18} className="mr-2" /> {saving ? '保存中...' : '保存设置'}
          </button>
          <button
            onClick={handleResetVotes}
            disabled={resetting}
            className="flex-1 flex items-center justify-center bg-red-500 text-white py-2 px-4 rounded-md hover:bg-red-600 disabled:bg-red-300 transition-colors"
          >
            <RotateCcw size={18} className="mr-2" /> {resetting ? '重置中...' : '重置投票'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
