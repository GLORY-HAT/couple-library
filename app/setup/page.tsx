'use client';

import React, { useState } from 'react';
import { supabase } from '../../lib/supabase'; // 注意路径，如果在 src 下可能要用 @/lib/supabase

export default function SetupPage() {
  // 我们增加了两个状态，用来实时保存你在输入框里打的字
  // 默认值填了 Hat，但你可以随时在页面上删掉重写！
  const [name1, setName1] = useState('Hat');
  const [name2, setName2] = useState(''); 
  const [status, setStatus] = useState('等待执行...');

  const initializeUsers = async () => {
    // 加一点点小验证，防止提交空名字
    if (!name1.trim() || !name2.trim()) {
      setStatus('⚠️ 两个名字都必须填上哦！');
      return;
    }

    setStatus('正在写入数据库...');
    
    // 把硬编码的名字换成了你输入框里的值
    const { data, error } = await supabase
      .from('users')
      .insert([
        { name: name1 },
        { name: name2 }
      ])
      .select();

    if (error) {
      console.error('写入失败:', error);
      setStatus(`出错了: ${error.message}`);
    } else {
      console.log('写入成功:', data);
      setStatus(`🎉 成功！[${name1}] 和 [${name2}] 的身份已刻入基石。`);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50 font-sans p-4">
      <div className="bg-white p-8 md:p-10 rounded-2xl shadow-lg border border-gray-100 text-center max-w-md w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">命名你们的书房</h1>
        <p className="text-gray-500 mb-8 text-sm">
          写下你们在这个数字空间里的专属代号。
        </p>
        
        {/* 输入框区域 */}
        <div className="space-y-4 mb-8 text-left">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">你的名字/昵称</label>
            <input 
              type="text" 
              value={name1}
              onChange={(e) => setName1(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="例如: Hat"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">她的名字/昵称</label>
            <input 
              type="text" 
              value={name2}
              onChange={(e) => setName2(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all"
              placeholder="例如: S"
            />
          </div>
        </div>
        
        <button 
          onClick={initializeUsers}
          className="w-full bg-gray-900 text-white font-semibold py-3 px-4 rounded-xl hover:bg-gray-800 transition-colors mb-4 shadow-sm"
        >
          正式登记
        </button>
        
        <div className="text-sm font-medium text-gray-700 bg-gray-50 py-3 rounded-lg border border-gray-100 min-h-[44px] flex items-center justify-center">
          <span className={status.includes('成功') ? 'text-green-600' : status.includes('⚠️') ? 'text-amber-600' : 'text-gray-600'}>
            {status}
          </span>
        </div>
      </div>
    </div>
  );
}