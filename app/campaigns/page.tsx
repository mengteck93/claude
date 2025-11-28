'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface CampaignStats {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: string;
  totalRecipients: number;
  createdAt: string;
  stats: CampaignStats;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  const fetchCampaigns = async () => {
    try {
      const url = filter ? `/api/campaigns?status=${filter}` : '/api/campaigns';
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch campaigns');
      const data = await response.json();
      setCampaigns(data);
    } catch (error) {
      toast.error('Failed to load campaigns');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, [filter]);

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      draft: 'badge-neutral',
      sending: 'badge-info',
      completed: 'badge-success',
      failed: 'badge-error',
      paused: 'badge-warning',
    };
    return badges[status] || 'badge-neutral';
  };

  const getProgressPercentage = (stats: CampaignStats) => {
    if (stats.total === 0) return 0;
    return Math.round(((stats.sent + stats.failed) / stats.total) * 100);
  };

  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg">
        <div className="flex-1">
          <Link href="/" className="btn btn-ghost text-xl">
            Email Broadcast Tool
          </Link>
        </div>
        <div className="flex-none">
          <Link href="/campaigns/new" className="btn btn-primary">
            New Campaign
          </Link>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Campaigns</h1>

        {/* Status Filter Tabs */}
        <div className="tabs tabs-boxed mb-6">
          <button
            className={`tab ${filter === '' ? 'tab-active' : ''}`}
            onClick={() => setFilter('')}
          >
            All
          </button>
          <button
            className={`tab ${filter === 'draft' ? 'tab-active' : ''}`}
            onClick={() => setFilter('draft')}
          >
            Draft
          </button>
          <button
            className={`tab ${filter === 'sending' ? 'tab-active' : ''}`}
            onClick={() => setFilter('sending')}
          >
            Sending
          </button>
          <button
            className={`tab ${filter === 'completed' ? 'tab-active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-xl text-base-content/60 mb-4">No campaigns found</p>
            <Link href="/campaigns/new" className="btn btn-primary">
              Create Your First Campaign
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto bg-base-100 rounded-lg shadow">
            <table className="table">
              <thead>
                <tr>
                  <th>Campaign Name</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Recipients</th>
                  <th>Progress</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign.id} className="hover">
                    <td>
                      <Link
                        href={`/campaigns/${campaign.id}`}
                        className="font-semibold hover:link"
                      >
                        {campaign.name}
                      </Link>
                    </td>
                    <td>{campaign.subject}</td>
                    <td>
                      <span className={`badge ${getStatusBadge(campaign.status)}`}>
                        {campaign.status}
                      </span>
                    </td>
                    <td>{campaign.totalRecipients}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <progress
                          className="progress progress-primary w-32"
                          value={getProgressPercentage(campaign.stats)}
                          max="100"
                        ></progress>
                        <span className="text-sm">
                          {getProgressPercentage(campaign.stats)}%
                        </span>
                      </div>
                      <div className="text-xs text-base-content/60">
                        {campaign.stats.sent} sent, {campaign.stats.failed} failed
                      </div>
                    </td>
                    <td>{new Date(campaign.createdAt).toLocaleDateString()}</td>
                    <td>
                      <Link
                        href={`/campaigns/${campaign.id}`}
                        className="btn btn-sm btn-ghost"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
