'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 表单状态
  const [isScheduling, setIsScheduling] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [summary, setSummary] = useState(''); // 开会前是议程目标，开会后是纪要
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);

    // 获取可供选择的书籍
    const { data: booksData } = await supabase.from('books').select('id, title').order('created_at', { ascending: false });
    if (booksData) {
      setBooks(booksData);
      if (booksData.length > 0) setSelectedBookId(booksData[0].id);
    }

    // 获取所有会议，关联书籍信息，并按时间排序
    const { data: meetingsData } = await supabase
      .from('meetings')
      .select('id, meeting_date, summary, books ( id, title )')
      .order('meeting_date', { ascending: false }); // 最新的排前面

    if (meetingsData) setMeetings(meetingsData);
    
    setIsLoading(false);
  };

  const handleSchedule = async () => {
    if (!meetingDate) return alert('请选择开会时间哦！');
    if (!selectedBookId) return alert('请先选择一本共读的书！');

    setIsSubmitting(true);
    const { error } = await supabase
      .from('meetings')
      .insert([{ 
        target_book_id: selectedBookId, 
        meeting_date: new Date(meetingDate).toISOString(), // 转换为标准时间格式
        summary: summary 
      }]);
    setIsSubmitting(false);

    if (error) alert('安排失败: ' + error.message);
    else {
      setIsScheduling(false);
      setMeetingDate('');
      setSummary('');
      fetchData(); // 刷新数据
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("确定要取消/删除这次读书会记录吗？")) return;
    const { error } = await supabase.from('meetings').delete().eq('id', id);
    if (error) alert('删除失败: ' + error.message);
    else fetchData();
  };

  // --- 核心时间分流逻辑 ---
  const now = new Date();
  // 过滤出即将到来的会议（时间在当前之后），并按时间正序排列（最先到来的排前面）
  const upcomingMeetings = meetings
    .filter(m => new Date(m.meeting_date) >= now)
    .sort((a, b) => new Date(a.meeting_date).getTime() - new Date(b.meeting_date).getTime());
  
  // 过滤出已经过去的会议（时间在当前之前），保持倒序排列（最近过去的排前面）
  const pastMeetings = meetings
    .filter(m => new Date(m.meeting_date) < now);

  // 辅助函数：格式化时间为漂亮的中文展示
  const formatDateTime = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleString('zh-CN', { 
      month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' 
    });
  };

  return (
    <main className="flex-1 overflow-y-auto p-10">
      <header className="mb-10 flex justify-between items-center max-w-4xl">
        <div>
          <h2 className="text-3xl font-semibold text-gray-900">每周读书会</h2>
          <p className="text-gray-500 mt-2">一杯咖啡，两本书，和无话不谈的周末时光。</p>
        </div>
        {!isScheduling && (
          <button onClick={() => setIsScheduling(true)} className="bg-gray-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors shadow-sm">
            + 安排下一次读书会
          </button>
        )}
      </header>

      <div className="max-w-4xl space-y-10">
        
        {/* 新增日程表单 */}
        {isScheduling && (
          <div className="bg-white p-6 rounded-2xl border-2 border-indigo-200 shadow-md animate-in fade-in slide-in-from-top-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900">🗓️ 定下约定</h3>
              <button onClick={() => setIsScheduling(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="space-y-4">
              <div className="flex gap-4">
                <select value={selectedBookId} onChange={(e) => setSelectedBookId(e.target.value)} className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 text-gray-700">
                  <option value="" disabled>选择本期共读书籍...</option>
                  {books.map(b => <option key={b.id} value={b.id}>《{b.title}》</option>)}
                </select>
                <input 
                  type="datetime-local" 
                  value={meetingDate} 
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 text-gray-700"
                />
              </div>
              <textarea 
                placeholder="这周的目标进度是什么？或者有什么想重点探讨的问题？" 
                value={summary} onChange={(e) => setSummary(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 bg-gray-50/50" rows={3}
              />
              <div className="flex justify-end pt-2">
                <button onClick={handleSchedule} disabled={isSubmitting} className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:bg-indigo-300">
                  {isSubmitting ? '保存中...' : '确认日程'}
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-10 text-gray-400">正在翻阅日历...</div>
        ) : (
          <>
            {/* Focus: 即将到来的读书会 */}
            <section>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">即将到来 (Upcoming)</h3>
              
              {upcomingMeetings.length === 0 ? (
                <div className="bg-gray-50 p-6 rounded-xl border border-dashed border-gray-200 text-center text-sm text-gray-500">
                  最近还没有安排日程哦，快点击右上角约个时间吧！
                </div>
              ) : (
                <div className="space-y-6">
                  {upcomingMeetings.map((meeting, index) => (
                    <div key={meeting.id} className="bg-white p-7 rounded-2xl border-2 border-indigo-100 shadow-sm relative overflow-hidden group">
                      {/* 只有最近的一场（第一场）顶部有紫色高亮条 */}
                      {index === 0 && <div className="absolute top-0 left-0 w-full h-1.5 bg-indigo-500"></div>}
                      
                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <div className="text-2xl font-bold text-gray-900">{index === 0 ? '下一次 Sync ☕️' : '未来的 Sync'}</div>
                          <div className="text-indigo-600 font-medium mt-1">{formatDateTime(meeting.meeting_date)}</div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span className="bg-indigo-50 text-indigo-700 text-xs px-3 py-1 rounded-full font-semibold border border-indigo-100">
                            等待赴约
                          </span>
                          <button onClick={() => handleDelete(meeting.id)} className="text-xs text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                            取消日程
                          </button>
                        </div>
                      </div>

                      <div className="bg-gray-50 p-5 rounded-xl border border-gray-100 mb-2">
                        <div className="text-xs text-gray-500 mb-1">本期主题书籍</div>
                        <div className="font-semibold text-gray-900 mb-3">《{meeting.books?.title || '未知书籍'}》</div>
                        
                        {meeting.summary && (
                          <>
                            <div className="text-xs text-gray-500 mb-1 border-t border-gray-200 pt-3">讨论目标 / 议程</div>
                            <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{meeting.summary}</div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Timeline: 往期回顾 */}
            <section>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">往期回顾 (Past Meetings)</h3>
              
              {pastMeetings.length === 0 ? (
                <div className="text-sm text-gray-400 ml-2">还没有过去的会议纪要。</div>
              ) : (
                <div className="space-y-6 border-l-2 border-gray-100 ml-3 pl-6">
                  {pastMeetings.map((meeting) => (
                    <div key={meeting.id} className="relative group">
                      {/* 时间轴圆点 */}
                      <div className="absolute -left-[31px] top-1 w-4 h-4 bg-gray-200 border-2 border-white rounded-full group-hover:bg-indigo-300 transition-colors"></div>
                      
                      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                          <div className="text-sm font-medium text-gray-500">{formatDateTime(meeting.meeting_date)}</div>
                          <button onClick={() => handleDelete(meeting.id)} className="text-xs text-gray-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                            删除记录
                          </button>
                        </div>
                        <h4 className="text-lg font-bold text-gray-900 mb-2">关于《{meeting.books?.title || '未知书籍'}》的讨论</h4>
                        
                        {meeting.summary ? (
                          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                            {meeting.summary}
                          </p>
                        ) : (
                          <p className="text-gray-400 text-sm italic">那次会议你们聊得太投入，忘记写纪要啦。</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}