'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function LibraryDashboard() {
  const [isNominating, setIsNominating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- 核心数据状态 ---
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [partner, setPartner] = useState<any>(null);
  const [nominatedBooks, setNominatedBooks] = useState<any[]>([]);
  const [currentBook, setCurrentBook] = useState<any>(null);
  
  // --- 进度状态（为了让拖拽非常丝滑，我们在本地单独存一份状态） ---
  const [myProgress, setMyProgress] = useState(0);
  const [partnerProgress, setPartnerProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    
    // 1. 获取用户
    const { data: userData } = await supabase.from('users').select('*').order('created_at', { ascending: true });
    let user1, user2;
    if (userData && userData.length >= 2) {
      user1 = userData[0]; user2 = userData[1];
      setCurrentUser(user1); 
      setPartner(user2);     
    }

    // 2. 获取候选池的书
    const { data: booksData } = await supabase.from('books').select('*').eq('status', 'nominating').order('created_at', { ascending: false });
    if (booksData) setNominatedBooks(booksData);

    // 3. 获取当前正在共读的书
    const { data: currentData } = await supabase.from('books').select('*').eq('status', 'current').limit(1);
    
    if (currentData && currentData.length > 0) {
      const activeBook = currentData[0];
      setCurrentBook(activeBook);

      // 4. 如果有正在读的书，去拉取你们俩的进度
      if (user1 && user2) {
        const { data: progressData } = await supabase
          .from('user_book_progress')
          .select('*')
          .eq('book_id', activeBook.id);
          
        if (progressData) {
          const p1 = progressData.find(p => p.user_id === user1.id);
          const p2 = progressData.find(p => p.user_id === user2.id);
          setMyProgress(p1 ? p1.progress_percentage : 0);
          setPartnerProgress(p2 ? p2.progress_percentage : 0);
        }
      }
    } else {
      setCurrentBook(null); // 如果没有共读的书，清空
    }
    
    setIsLoading(false);
  };

  // --- 提交提名 ---
  const handleNominate = async () => {
    if (!newTitle.trim()) return; 
    setIsSubmitting(true);
    const { error } = await supabase.from('books').insert([{ title: newTitle, author: newAuthor || '佚名', status: 'nominating' }]);
    setIsSubmitting(false);
    if (!error) {
      setNewTitle(''); setNewAuthor(''); setIsNominating(false); fetchData(); 
    }
  };

  // --- 🌟 核心新功能：将一本书设为“当前共读” ---
  const startReading = async (bookId: string) => {
    setIsLoading(true);
    
    // 如果之前有正在读的书，先把它标记为“已读完 (finished)”
    if (currentBook) {
      await supabase.from('books').update({ status: 'finished' }).eq('id', currentBook.id);
    }

    // 把新选的书状态改为“正在读 (current)”
    await supabase.from('books').update({ status: 'current' }).eq('id', bookId);

    // 为你们两个创建初始进度 (0%)
    await supabase.from('user_book_progress').insert([
      { user_id: currentUser.id, book_id: bookId, progress_percentage: 0 },
      { user_id: partner.id, book_id: bookId, progress_percentage: 0 }
    ]);

    fetchData(); // 刷新页面展示新状态！
  };

  // --- 🌟 核心新功能：松开滑块时，保存进度到数据库 ---
  const saveProgressToDB = async (userId: string, percentage: number) => {
    if (!currentBook) return;
    
    // 更新数据库里的进度
    await supabase
      .from('user_book_progress')
      .update({ progress_percentage: percentage })
      .eq('user_id', userId)
      .eq('book_id', currentBook.id);
  };

  return (
    <main className="flex-1 overflow-y-auto p-10">
      
      <header className="flex justify-between items-end mb-10">
        <div>
          <h2 className="text-3xl font-semibold text-gray-900">
            {isLoading ? '加载中...' : `下午好，${currentUser?.name || 'Hat'}`}
          </h2>
          <p className="text-gray-500 mt-2">欢迎来到你们的专属数字书房。</p>
        </div>
      </header>

      {/* 焦点区域：本期共读 */}
      <section className="mb-12">
        <h3 className="text-lg font-medium text-gray-900 mb-4 border-b pb-2">本期共读</h3>
        
        {!currentBook ? (
          // 如果没有共读书籍的空状态
          <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-10 flex flex-col items-center justify-center text-gray-400">
            <span className="text-4xl mb-3">📚</span>
            <p className="text-sm font-medium">目前还没有正在共读的书，从下方选一本开始吧！</p>
          </div>
        ) : (
          // 有共读书籍的真实状态
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-8 items-center md:items-start relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-50 to-transparent rounded-full -mr-20 -mt-20 opacity-50 pointer-events-none"></div>
            
            {/* 封面占位符 (如果以后数据库存了真实的封面链接，可以在这里用 <img> 渲染) */}
            <div className="w-32 h-48 bg-indigo-100 text-indigo-800 font-bold rounded-lg shadow-md flex-shrink-0 flex items-center justify-center text-xl border border-indigo-200 relative z-10 text-center p-2">
              {currentBook.title}
            </div>
            
            <div className="flex-1 w-full relative z-10">
              <div className="mb-6">
                <div className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold tracking-widest uppercase rounded-full mb-3">正在进行中</div>
                <h4 className="text-2xl font-bold text-gray-900">{currentBook.title}</h4>
                <p className="text-base text-gray-500 mt-1">{currentBook.author}</p>
              </div>
              
              <div className="space-y-6 bg-gray-50 p-6 rounded-xl border border-gray-100">
                
                {/* 你的进度滑块 */}
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-semibold text-blue-600 flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs">
                        {currentUser?.name?.charAt(0) || 'H'}
                      </div>
                      {currentUser?.name || 'Hat'} 的进度
                    </span>
                    <span className="text-sm font-bold text-blue-600">{myProgress}%</span>
                  </div>
                  {/* 滑块组件 */}
                  <input 
                    type="range" min="0" max="100" 
                    value={myProgress}
                    onChange={(e) => setMyProgress(Number(e.target.value))} // 拖拽时立刻改变本地数值和颜色
                    onMouseUp={(e) => saveProgressToDB(currentUser.id, Number((e.target as HTMLInputElement).value))} // 松手时保存到数据库
                    onTouchEnd={(e) => saveProgressToDB(currentUser.id, Number((e.target as HTMLInputElement).value))} // 兼容手机触摸松手
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                {/* 她的进度滑块 */}
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-semibold text-rose-600 flex items-center gap-2">
                      <div className="w-6 h-6 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xs">
                        {partner?.name?.charAt(0) || 'S'}
                      </div>
                      {partner?.name || '她'}的进度
                    </span>
                    <span className="text-sm font-bold text-rose-600">{partnerProgress}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="100" 
                    value={partnerProgress}
                    onChange={(e) => setPartnerProgress(Number(e.target.value))}
                    onMouseUp={(e) => saveProgressToDB(partner.id, Number((e.target as HTMLInputElement).value))}
                    onTouchEnd={(e) => saveProgressToDB(partner.id, Number((e.target as HTMLInputElement).value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-rose-500"
                  />
                </div>

              </div>
            </div>
          </div>
        )}
      </section>

      {/* 下方区域：真实的数据候选池 */}
      <section>
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-lg font-medium text-gray-900">下一本读什么？(候选池)</h3>
          {!isNominating && (
            <button onClick={() => setIsNominating(true)} className="text-sm text-indigo-600 font-medium hover:underline">
              + 提名新书
            </button>
          )}
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          
          {/* 提名输入表单 */}
          {isNominating ? (
            <div className="aspect-[2/3] bg-white rounded-xl border-2 border-indigo-400 shadow-md p-4 flex flex-col justify-center transition-all relative">
              <button onClick={() => setIsNominating(false)} className="absolute top-2 right-3 text-gray-400 hover:text-gray-600 text-sm">✕</button>
              <div className="space-y-3 mt-4">
                <input type="text" placeholder="书名..." value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full text-sm px-3 py-2 border border-gray-200 rounded focus:outline-none focus:border-indigo-500 font-medium text-gray-900" autoFocus />
                <input type="text" placeholder="作者..." value={newAuthor} onChange={(e) => setNewAuthor(e.target.value)} className="w-full text-xs px-3 py-2 border border-gray-200 rounded focus:outline-none focus:border-indigo-500 text-gray-600" />
                <button onClick={handleNominate} disabled={isSubmitting} className="w-full bg-indigo-600 text-white text-xs font-bold py-2 rounded hover:bg-indigo-700 transition-colors disabled:bg-indigo-300">
                  {isSubmitting ? '保存中...' : '确认提名'}
                </button>
              </div>
            </div>
          ) : (
            <div onClick={() => setIsNominating(true)} className="aspect-[2/3] bg-gray-50 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100 hover:border-indigo-300 hover:text-indigo-500 cursor-pointer transition-all">
              <span className="text-2xl mb-2">+</span>
              <span className="text-sm font-medium">提名书籍</span>
            </div>
          )}

          {/* 候选池书籍渲染 */}
          {nominatedBooks.map((book) => (
            <div key={book.id} className="aspect-[2/3] bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow flex flex-col relative overflow-hidden group">
              
              {/* 卡片主内容 */}
              <div className="flex-1 p-4 flex flex-col justify-end">
                <h4 className="font-bold text-gray-900 text-sm line-clamp-2 leading-tight mb-1">{book.title}</h4>
                <p className="text-xs text-gray-500 truncate">{book.author}</p>
              </div>

              {/* 🌟 悬停时出现的“开始共读”按钮 */}
              <div className="absolute inset-0 bg-white/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
                <button 
                  onClick={() => startReading(book.id)}
                  className="bg-gray-900 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md hover:bg-indigo-600 transition-colors w-full"
                >
                  🚀 设为本期共读
                </button>
              </div>
            </div>
          ))}

        </div>
      </section>
    </main>
  );
}