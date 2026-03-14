'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import {
  Users,
  Trophy,
  Trash2,
  RefreshCcw,
  TrendingUp,
  UserPlus,
  Edit2,
  Loader2
} from 'lucide-react';

// Types
interface LeaderboardItem {
  rank: number;
  playerId: string;
  score: number;
  user: {
    id: string;
    name: string;
  };
}

export default function Home() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'players'>('leaderboard');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [editingPlayer, setEditingPlayer] = useState<{ id: string, name: string } | null>(null);

  // Queries
  const { data: leaderboardData, isLoading: lbLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const res = await api.get('/leaderboard/all');
      return res.data.leaderboard as LeaderboardItem[];
    },
    refetchInterval: 3000,
  });

  const { data: playersData } = useQuery({
    queryKey: ['players'],
    queryFn: async () => {
      const res = await api.get('/leaderboard/all?limit=100');
      return res.data.leaderboard as LeaderboardItem[];
    },
  });

  // Mutations
  const createPlayerMutation = useMutation({
    mutationFn: (name: string) => api.post('/players', { name, periods: ['all'] }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['players'] });
      setNewPlayerName('');
    },
  });

  const updatePlayerMutation = useMutation({
    mutationFn: ({ id, name }: { id: string, name: string }) => api.patch(`/players/${id}`, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['players'] });
      setEditingPlayer(null);
    },
  });

  const deletePlayerMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/players/${id}`, { data: { periods: [] } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['players'] });
    },
  });

  const incrementScoreMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string, amount: number }) =>
      api.post(`/players/${id}/score/increment`, { increment: amount, periods: [] }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['players'] });
    },
  });

  const isAnyMutationPending =
    createPlayerMutation.isPending ||
    updatePlayerMutation.isPending ||
    deletePlayerMutation.isPending ||
    incrementScoreMutation.isPending;

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8 text-black">
      <div className="max-w-5xl mx-auto">
        <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-black flex items-center gap-2">
              <Trophy className="text-yellow-500" /> Hệ Thống Bảng Xếp Hạng
            </h1>
            <p className="text-black opacity-70 mt-1">Xếp hạng thời gian thực với Redis</p>
          </div>

          <div className="flex bg-white rounded-lg p-1 shadow-sm border border-black/10">
            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`px-4 py-2 rounded-md transition-all flex items-center gap-2 ${activeTab === 'leaderboard' ? 'bg-indigo-600 text-white shadow' : 'text-black hover:bg-gray-100'}`}
            >
              <TrendingUp size={18} /> Bảng xếp hạng
            </button>
            <button
              onClick={() => setActiveTab('players')}
              className={`px-4 py-2 rounded-md transition-all flex items-center gap-2 ${activeTab === 'players' ? 'bg-indigo-600 text-white shadow' : 'text-black hover:bg-gray-100'}`}
            >
              <Users size={18} /> Quản lý người chơi
            </button>
          </div>
        </header>

        {activeTab === 'leaderboard' ? (
          <div className="grid grid-cols-1 gap-6">
            {/* Top 3 Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {leaderboardData?.slice(0, 3).map((item, idx) => (
                <div key={item.playerId} className="bg-white p-6 rounded-xl shadow-sm border border-black/10 border-t-4 border-t-indigo-500 flex flex-col items-center text-center">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mb-3 ${idx === 0 ? 'bg-yellow-100 text-black' : idx === 1 ? 'bg-gray-100 text-black' : 'bg-orange-100 text-black'}`}>
                    {idx + 1}
                  </div>
                  <h3 className="font-bold text-lg text-black">{item.user.name}</h3>
                  <p className="text-black font-mono text-xl font-bold">{item.score.toLocaleString()} điểm</p>
                </div>
              ))}
            </div>

            {/* Leaderboard Table */}
            <div className="bg-white rounded-xl shadow-sm border border-black/10 overflow-hidden">
              <div className="p-4 border-b flex justify-between items-center bg-gray-50 border-black/5">
                <h2 className="font-semibold text-black">Xếp hạng thời gian thực (Top 100)</h2>
                <RefreshCcw size={16} className={`text-black ${lbLoading ? 'animate-spin' : ''}`} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-black text-sm border-b border-black/5">
                    <tr>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider">Hạng</th>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider">Người chơi</th>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider">Điểm số</th>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider text-center">Thử nghiệm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {leaderboardData?.map((item) => (
                      <tr key={item.playerId} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 font-black text-black">#{item.rank}</td>
                        <td className="px-6 py-4 font-semibold text-black">{item.user.name}</td>
                        <td className="px-6 py-4 font-mono text-black font-black">{item.score.toLocaleString()}</td>
                        <td className="px-6 py-4">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => incrementScoreMutation.mutate({ id: item.playerId, amount: 10 })}
                              disabled={isAnyMutationPending}
                              className="w-12 h-8 flex items-center justify-center text-xs font-bold bg-green-50 text-black border border-black/10 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
                            >
                              {incrementScoreMutation.isPending && incrementScoreMutation.variables?.id === item.playerId && incrementScoreMutation.variables?.amount === 10 ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : '+10'}
                            </button>
                            <button
                              onClick={() => incrementScoreMutation.mutate({ id: item.playerId, amount: 100 })}
                              disabled={isAnyMutationPending}
                              className="w-12 h-8 flex items-center justify-center text-xs font-bold bg-indigo-50 text-black border border-black/10 rounded-lg hover:bg-indigo-200 transition-colors disabled:opacity-50"
                            >
                              {incrementScoreMutation.isPending && incrementScoreMutation.variables?.id === item.playerId && incrementScoreMutation.variables?.amount === 100 ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : '+100'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Create Player */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-black/10">
              <h2 className="font-bold text-black mb-4 flex items-center gap-2 uppercase tracking-wide">
                <UserPlus size={18} /> {editingPlayer ? 'Cập nhật người chơi' : 'Đăng ký người chơi mới'}
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editingPlayer ? editingPlayer.name : newPlayerName}
                  onChange={(e) => editingPlayer ? setEditingPlayer({ ...editingPlayer, name: e.target.value }) : setNewPlayerName(e.target.value)}
                  placeholder="Nhập tên người chơi..."
                  className="flex-1 px-4 py-2 border border-black/20 rounded-lg focus:ring-2 focus:ring-black focus:border-black focus:outline-none text-black placeholder-black/40"
                />
                {editingPlayer ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updatePlayerMutation.mutate({ id: editingPlayer.id, name: editingPlayer.name })}
                      disabled={updatePlayerMutation.isPending}
                      className="min-w-[80px] flex items-center justify-center px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 font-bold transition-colors disabled:opacity-50"
                    >
                      {updatePlayerMutation.isPending ? <Loader2 size={18} className="animate-spin" /> : 'Lưu'}
                    </button>
                    <button
                      onClick={() => setEditingPlayer(null)}
                      className="px-6 py-2 bg-gray-100 text-black rounded-lg hover:bg-gray-200 font-bold transition-colors border border-black/10"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => createPlayerMutation.mutate(newPlayerName)}
                    disabled={!newPlayerName || createPlayerMutation.isPending}
                    className="min-w-[140px] flex items-center justify-center px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 font-bold transition-colors disabled:opacity-50"
                  >
                    {createPlayerMutation.isPending ? <Loader2 size={18} className="animate-spin" /> : 'Thêm người chơi'}
                  </button>
                )}
              </div>
            </div>

            {/* Players List */}
            <div className="bg-white rounded-xl shadow-sm border border-black/10 overflow-hidden">
              <div className="p-4 border-b bg-gray-50 border-black/5">
                <h2 className="font-bold text-black uppercase tracking-wide">Tất cả người chơi</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-black text-sm border-b border-black/5">
                    <tr>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider">Tên người chơi</th>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider">Điểm hiện tại</th>
                      <th className="px-6 py-3 font-bold uppercase tracking-wider text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {playersData?.map((item) => (
                      <tr key={item.playerId} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-black font-semibold">{item.user.name}</td>
                        <td className="px-6 py-4 font-mono text-black font-bold">{item.score.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-3">
                            <button
                              onClick={() => setEditingPlayer({ id: item.playerId, name: item.user.name })}
                              disabled={isAnyMutationPending}
                              className="p-2 text-black hover:bg-gray-100 rounded-lg transition-colors border border-black/5 disabled:opacity-30"
                              title="Sửa tên"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => deletePlayerMutation.mutate(item.playerId)}
                              disabled={isAnyMutationPending}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-black/5 disabled:opacity-30"
                              title="Xóa người chơi"
                            >
                              {deletePlayerMutation.isPending && deletePlayerMutation.variables === item.playerId ? (
                                <Loader2 size={18} className="animate-spin" />
                              ) : (
                                <Trash2 size={18} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
