'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Campaign {
  id: string;
  name: string;
  subject: string;
  fromEmail: string;
  fromName: string;
  markdownTemplate: string;
  status: string;
  totalRecipients: number;
  createdAt: string;
  emailJobs: EmailJob[];
}

interface EmailJob {
  id: string;
  toEmail: string;
  toName: string | null;
  status: string;
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

interface Stats {
  total: number;
  sent: number;
  failed: number;
  pending: number;
  completionPercentage: number;
}

export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'recipients' | 'failures'>(
    'overview'
  );
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchCampaign = async () => {
    try {
      const response = await fetch(`/api/campaigns/${id}`);
      if (!response.ok) throw new Error('Failed to fetch campaign');
      const data = await response.json();
      setCampaign(data);
    } catch (error) {
      toast.error('Failed to load campaign');
      console.error(error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`/api/campaigns/${id}/stats`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaign();
    fetchStats();
  }, [id]);

  useEffect(() => {
    if (autoRefresh && campaign?.status === 'sending') {
      const interval = setInterval(() => {
        fetchStats();
        fetchCampaign();
      }, 10000); // Refresh every 10 seconds

      return () => clearInterval(interval);
    }
  }, [autoRefresh, campaign?.status]);

  useEffect(() => {
    if (campaign?.status === 'sending') {
      setAutoRefresh(true);
    }
  }, [campaign?.status]);

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      draft: 'badge-neutral',
      sending: 'badge-info',
      completed: 'badge-success',
      failed: 'badge-error',
      paused: 'badge-warning',
      queued: 'badge-ghost',
      sent: 'badge-success',
    };
    return badges[status] || 'badge-neutral';
  };

  const exportFailures = () => {
    if (!campaign) return;

    const failures = campaign.emailJobs.filter((job) => job.status === 'failed');
    const csv = [
      'Email,Name,Error Message,Created At',
      ...failures.map(
        (job) =>
          `${job.toEmail},${job.toName || ''},${job.errorMessage || ''},${job.createdAt}`
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campaign-${id}-failures.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex justify-center items-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!campaign || !stats) {
    return (
      <div className="min-h-screen bg-base-200 flex justify-center items-center">
        <p className="text-xl">Campaign not found</p>
      </div>
    );
  }

  const failures = campaign.emailJobs.filter((job) => job.status === 'failed');

  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg">
        <div className="flex-1">
          <Link href="/campaigns" className="btn btn-ghost text-xl">
            ← Back to Campaigns
          </Link>
        </div>
        <div className="flex-none">
          {campaign.status === 'sending' && (
            <button
              onClick={() => {
                fetchStats();
                fetchCampaign();
              }}
              className="btn btn-sm btn-ghost"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              Refresh
            </button>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-bold">{campaign.name}</h1>
            <span className={`badge ${getStatusBadge(campaign.status)} badge-lg`}>
              {campaign.status}
            </span>
          </div>
          <p className="text-base-content/60">
            Created {new Date(campaign.createdAt).toLocaleString()}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="stats shadow w-full mb-6">
          <div className="stat">
            <div className="stat-title">Total Recipients</div>
            <div className="stat-value">{stats.total}</div>
          </div>

          <div className="stat">
            <div className="stat-title">Sent</div>
            <div className="stat-value text-success">{stats.sent}</div>
          </div>

          <div className="stat">
            <div className="stat-title">Failed</div>
            <div className="stat-value text-error">{stats.failed}</div>
          </div>

          <div className="stat">
            <div className="stat-title">Pending</div>
            <div className="stat-value text-info">{stats.pending}</div>
          </div>
        </div>

        {/* Progress Bar */}
        {campaign.status === 'sending' && (
          <div className="card bg-base-100 shadow-xl mb-6">
            <div className="card-body">
              <h2 className="card-title">Progress</h2>
              <div className="flex items-center gap-4">
                <progress
                  className="progress progress-primary flex-1"
                  value={stats.completionPercentage}
                  max="100"
                ></progress>
                <span className="text-lg font-semibold">
                  {stats.completionPercentage}%
                </span>
              </div>
              <p className="text-sm text-base-content/60">
                Auto-refreshing every 10 seconds...
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="tabs tabs-boxed mb-4">
          <button
            className={`tab ${activeTab === 'overview' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`tab ${activeTab === 'recipients' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('recipients')}
          >
            Recipients ({campaign.emailJobs.length})
          </button>
          <button
            className={`tab ${activeTab === 'failures' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('failures')}
          >
            Failures ({failures.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <h2 className="card-title">Campaign Details</h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold">Subject:</p>
                  <p>{campaign.subject}</p>
                </div>
                <div>
                  <p className="font-semibold">From:</p>
                  <p>
                    {campaign.fromName} &lt;{campaign.fromEmail}&gt;
                  </p>
                </div>
              </div>

              <div className="divider"></div>

              <h3 className="font-semibold mb-2">Email Content Preview:</h3>
              <div
                className="prose max-w-none bg-base-200 p-4 rounded-lg"
                dangerouslySetInnerHTML={{
                  __html: campaign.markdownTemplate.replace(/\n/g, '<br>'),
                }}
              />
            </div>
          </div>
        )}

        {activeTab === 'recipients' && (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <h2 className="card-title">All Recipients</h2>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Sent At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaign.emailJobs.map((job) => (
                      <tr key={job.id}>
                        <td>{job.toEmail}</td>
                        <td>{job.toName || '-'}</td>
                        <td>
                          <span className={`badge ${getStatusBadge(job.status)}`}>
                            {job.status}
                          </span>
                        </td>
                        <td>
                          {job.sentAt
                            ? new Date(job.sentAt).toLocaleString()
                            : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'failures' && (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <div className="flex items-center justify-between mb-4">
                <h2 className="card-title">Failed Emails</h2>
                {failures.length > 0 && (
                  <button onClick={exportFailures} className="btn btn-sm btn-outline">
                    Export CSV
                  </button>
                )}
              </div>

              {failures.length === 0 ? (
                <p className="text-center text-base-content/60 py-8">
                  No failures yet
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Name</th>
                        <th>Error Message</th>
                        <th>Created At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {failures.map((job) => (
                        <tr key={job.id}>
                          <td>{job.toEmail}</td>
                          <td>{job.toName || '-'}</td>
                          <td className="max-w-md truncate">
                            {job.errorMessage || '-'}
                          </td>
                          <td>{new Date(job.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
