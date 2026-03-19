'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function SparksPage() {
  const [notes, setNotes] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // 新增笔记的状态
  const [isAdding, setIsAdding] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [quote, setQuote] = useState('');
  const [thought, setThought] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- 新增：用于“修改”功能的状态 ---
  const [editingNoteId, setEditingNoteId] = useState('');
  const [editQuote, setEditQuote] = useState('');
  const [editThought, setEditThought] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    const { data: usersData } = await supabase.from('users').select('*').order('created_at', { ascending: true });
    if (usersData) {
      setUsers(usersData);
      setSelectedUserId(usersData[0]?.id);
    }

    const { data: booksData } = await supabase.from('books').select('id, title').order('created_at', { ascending: false });
    if (booksData) {
      setBooks(booksData);
      if (booksData.length > 0) setSelectedBookId(booksData[0].id);
    }

    const { data: notesData } = await supabase
      .from('notes')
      .select('id, quote, thought, created_at, users ( id, name ), books ( id, title )')
      .order('created_at', { ascending: false });
      
    if (notesData) setNotes(notesData);
    setIsLoading(false);
  };

  const handleSubmit = async () => {
    if (!quote.trim() && !thought.trim()) return;
    if (!selectedBookId) return alert("请先在主页添加一本书哦！");

    setIsSubmitting(true);
    const { error } = await supabase.from('notes').insert([{ user_id: selectedUserId, book_id: selectedBookId, quote, thought }]);
    setIsSubmitting(false);

    if (error) alert('保存失败: ' + error.message);
    else {
      setQuote(''); setThought(''); setIsAdding(false); fetchData(); 
    }
  };

  // --- 新增：删除功能 ---
  const handleDelete = async (id: string) => {
    // 加个确认框，防止误触
    const isConfirmed = window.confirm("确定要让这束思想火花消散吗？");
    if (!isConfirmed) return;

    const { error } = await supabase.from('notes').delete().eq('id', id);
    if (error) alert('删除失败: ' + error.message);
    else fetchData(); // 删完立刻刷新列表
  };

  // --- 新增：进入编辑状态 ---
  const startEdit = (note: any) => {
    setEditingNoteId(note.id);
    setEditQuote(note.quote || '');
    setEditThought(note.thought || '');
  };

  // --- 新增：保存修改 ---
  const handleUpdate = async () => {
    if (!editQuote.trim() && !editThought.trim()) return;
    setIsSubmitting(true);
    
    const { error } = await supabase
      .from('notes')
      .update({ quote: editQuote, thought: editThought })
      .eq('id', editingNoteId);

    setIsSubmitting(false);

    if (error) alert('更新失败: ' + error.message);
    else {
      setEditingNoteId(''); // 退出编辑状态
      fetchData(); // 刷新列表看最新结果
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <main className="flex-1 overflow-y-auto p-10">
      <header className="mb-10 flex justify-between items-center max-w-4xl">
        <div>
          <h2 className="text-3xl font-semibold text-gray-900">思想火花</h2>
          <p className="text-gray-500 mt-2">记录你们在字里行间找到的共鸣与深度思考。</p>
        </div>
        {!isAdding && (
          <button onClick={() => setIsAdding(true)} className="bg-gray-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors shadow-sm">
            + 记录新感悟
          </button>
        )}
      </header>

      <div className="space-y-8 max-w-4xl">
        
        {/* 新增笔记表单 */}
        {isAdding && (
          <div className="bg-white p-6 rounded-2xl border-2 border-indigo-200 shadow-md mb-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900">✨ 捕捉灵感</h3>
              <button onClick={() => setIsAdding(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="space-y-4">
              <div className="flex gap-4">
                <select value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 font-medium text-gray-700">
                  {users.map(u => <option key={u.id} value={u.id}>✍️ 我是：{u.name}</option>)}
                </select>
                <select value={selectedBookId} onChange={(e) => setSelectedBookId(e.target.value)} className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 text-gray-700">
                  <option value="" disabled>📚 选择关联书籍...</option>
                  {books.map(b => <option key={b.id} value={b.id}>《{b.title}》</option>)}
                </select>
              </div>
              <textarea placeholder="摘录让你心动的句子..." value={quote} onChange={(e) => setQuote(e.target.value)} className="w-full p-3 border border-gray-200 rounded-lg text-sm italic focus:outline-none focus:border-indigo-500 bg-gray-50/50" rows={2}/>
              <textarea placeholder="写下你的感悟与思考..." value={thought} onChange={(e) => setThought(e.target.value)} className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" rows={4}/>
              <div className="flex justify-end pt-2">
                <button onClick={handleSubmit} disabled={isSubmitting} className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:bg-indigo-300">
                  {isSubmitting ? '保存中...' : '封存火花'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 笔记流列表 */}
        {isLoading ? (
          <div className="text-center py-10 text-gray-400">正在翻阅笔记...</div>
        ) : notes.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-500">还没有任何笔记哦，快来记录下你们的第一缕思想火花吧！</div>
        ) : (
          notes.map((note) => {
            const isUser1 = users.length > 0 && note.users?.id === users[0].id;
            const themeColor = isUser1 ? 'blue' : 'rose';
            const Initial = note.users?.name ? note.users.name.charAt(0).toUpperCase() : '?';

            // 判断当前卡片是否处于“编辑模式”
            const isEditingThis = editingNoteId === note.id;

            return (
              <div key={note.id} className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow relative group">
                
                {/* 顶部信息与操作按钮 */}
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 bg-${themeColor}-100 text-${themeColor}-600 rounded-full flex items-center justify-center font-bold text-lg`}>
                      {Initial}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">{note.users?.name || '未知用户'}</div>
                      <div className="text-xs text-gray-500 mt-0.5">关于《{note.books?.title || '未知书籍'}》</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="text-xs text-gray-400">{formatDate(note.created_at)}</span>
                    
                    {/* 只有不在编辑模式下，才显示修改和删除按钮 (鼠标悬浮卡片时才会显现，保持极简) */}
                    {!isEditingThis && (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                        <button onClick={() => startEdit(note)} className="text-xs text-gray-400 hover:text-indigo-600 transition-colors">编辑</button>
                        <button onClick={() => handleDelete(note.id)} className="text-xs text-gray-400 hover:text-red-600 transition-colors">删除</button>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* 核心内容区：如果是编辑模式就渲染输入框，否则渲染纯文本 */}
                {isEditingThis ? (
                  <div className="space-y-3 animate-in fade-in">
                    <textarea 
                      value={editQuote} onChange={(e) => setEditQuote(e.target.value)}
                      className={`w-full p-3 border border-${themeColor}-200 rounded-lg text-sm italic focus:outline-none focus:border-${themeColor}-500 bg-${themeColor}-50/30`}
                      rows={2} placeholder="摘录（可选）"
                    />
                    <textarea 
                      value={editThought} onChange={(e) => setEditThought(e.target.value)}
                      className={`w-full p-3 border border-${themeColor}-200 rounded-lg text-sm focus:outline-none focus:border-${themeColor}-500`}
                      rows={4} placeholder="你的感悟"
                    />
                    <div className="flex justify-end space-x-2 pt-2">
                      <button onClick={() => setEditingNoteId('')} className="px-4 py-1.5 text-sm text-gray-500 hover:bg-gray-100 rounded-md transition-colors">取消</button>
                      <button onClick={handleUpdate} disabled={isSubmitting} className={`px-4 py-1.5 text-sm text-white bg-${themeColor}-600 hover:bg-${themeColor}-700 rounded-md transition-colors`}>
                        {isSubmitting ? '保存中...' : '保存修改'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {note.quote && (
                      <blockquote className={`border-l-4 border-${themeColor}-400 pl-4 bg-${themeColor}-50/50 py-2 pr-2 italic text-gray-700 mb-5 text-sm rounded-r-lg whitespace-pre-wrap`}>
                        “{note.quote}”
                      </blockquote>
                    )}
                    {note.thought && (
                      <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">
                        {note.thought}
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}