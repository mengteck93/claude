'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function NewCampaignPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadSummary, setUploadSummary] = useState<{
    totalUploaded: number;
    invalidEmails?: string[];
  } | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    fromEmail: process.env.NEXT_PUBLIC_SMTP_FROM_EMAIL || 'notifications@yourdomain.com',
    fromName: process.env.NEXT_PUBLIC_SMTP_FROM_NAME || 'Your Company',
    markdownTemplate: '# Hello!\n\nThis is your email content in **Markdown**.\n\n- Bullet point 1\n- Bullet point 2\n\n[Link to website](https://example.com)',
  });

  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleCreateCampaign = async () => {
    if (!formData.name || !formData.subject || !formData.markdownTemplate) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error('Failed to create campaign');

      const campaign = await response.json();
      setCreatedCampaignId(campaign.id);
      toast.success('Campaign created successfully!');
    } catch (error) {
      toast.error('Failed to create campaign');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const handleUploadCSV = async () => {
    if (!createdCampaignId) {
      toast.error('Please create the campaign first');
      return;
    }

    if (!uploadedFile) {
      toast.error('Please select a CSV file');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadedFile);

      const response = await fetch(`/api/campaigns/${createdCampaignId}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Failed to upload CSV');

      const result = await response.json();
      setUploadSummary(result);
      toast.success(`Successfully uploaded ${result.totalUploaded} recipients`);

      if (result.invalidEmails && result.invalidEmails.length > 0) {
        toast.error(`${result.invalidEmails.length} invalid emails skipped`);
      }
    } catch (error) {
      toast.error('Failed to upload CSV');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendTest = async () => {
    if (!createdCampaignId) {
      toast.error('Please create the campaign first');
      return;
    }

    if (!testEmail) {
      toast.error('Please enter a test email address');
      return;
    }

    setSendingTest(true);
    try {
      const response = await fetch(`/api/campaigns/${createdCampaignId}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testEmail }),
      });

      if (!response.ok) throw new Error('Failed to send test email');

      toast.success('Test email sent successfully!');
      setShowTestModal(false);
      setTestEmail('');
    } catch (error) {
      toast.error('Failed to send test email');
      console.error(error);
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendCampaign = async () => {
    if (!createdCampaignId) {
      toast.error('Please create the campaign first');
      return;
    }

    if (!uploadSummary || uploadSummary.totalUploaded === 0) {
      toast.error('Please upload recipients first');
      return;
    }

    if (!confirm(`Send campaign to ${uploadSummary.totalUploaded} recipients?`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/campaigns/${createdCampaignId}/send`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to send campaign');

      toast.success('Campaign started!');
      router.push(`/campaigns/${createdCampaignId}`);
    } catch (error) {
      toast.error('Failed to send campaign');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg">
        <div className="flex-1">
          <Link href="/campaigns" className="btn btn-ghost text-xl">
            ← Back to Campaigns
          </Link>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-6">New Campaign</h1>

        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h2 className="card-title mb-4">Campaign Details</h2>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Campaign Name *</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="input input-bordered"
                placeholder="Monthly Newsletter"
                disabled={!!createdCampaignId}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Subject *</span>
              </label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                className="input input-bordered"
                placeholder="Your Monthly Update"
                disabled={!!createdCampaignId}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">From Name *</span>
                </label>
                <input
                  type="text"
                  name="fromName"
                  value={formData.fromName}
                  onChange={handleChange}
                  className="input input-bordered"
                  disabled={!!createdCampaignId}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">From Email *</span>
                </label>
                <input
                  type="email"
                  name="fromEmail"
                  value={formData.fromEmail}
                  onChange={handleChange}
                  className="input input-bordered"
                  disabled={!!createdCampaignId}
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Email Content (Markdown) *</span>
              </label>
              <textarea
                name="markdownTemplate"
                value={formData.markdownTemplate}
                onChange={handleChange}
                className="textarea textarea-bordered h-64 font-mono"
                placeholder="# Hello!\n\nThis is your email content..."
                disabled={!!createdCampaignId}
              />
            </div>

            <div className="card-actions justify-end mt-4">
              <button
                onClick={() => setShowPreview(true)}
                className="btn btn-outline"
              >
                Preview
              </button>
              <button
                onClick={handleCreateCampaign}
                className="btn btn-primary"
                disabled={loading || !!createdCampaignId}
              >
                {loading ? (
                  <span className="loading loading-spinner"></span>
                ) : (
                  'Create Campaign'
                )}
              </button>
            </div>
          </div>
        </div>

        {createdCampaignId && (
          <>
            <div className="card bg-base-100 shadow-xl mt-6">
              <div className="card-body">
                <h2 className="card-title mb-4">Upload Recipients</h2>

                <div className="alert alert-info">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    className="stroke-current shrink-0 w-6 h-6"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                  <span>
                    CSV format: First row should be headers &quot;email,name&quot;
                  </span>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">CSV File</span>
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="file-input file-input-bordered"
                  />
                </div>

                {uploadSummary && (
                  <div className="alert alert-success mt-4">
                    <span>
                      ✓ Uploaded {uploadSummary.totalUploaded} recipients
                      {uploadSummary.invalidEmails &&
                        uploadSummary.invalidEmails.length > 0 &&
                        ` (${uploadSummary.invalidEmails.length} invalid emails skipped)`}
                    </span>
                  </div>
                )}

                <div className="card-actions justify-end mt-4">
                  <button
                    onClick={handleUploadCSV}
                    className="btn btn-primary"
                    disabled={loading || !uploadedFile}
                  >
                    {loading ? (
                      <span className="loading loading-spinner"></span>
                    ) : (
                      'Upload Recipients'
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="card bg-base-100 shadow-xl mt-6">
              <div className="card-body">
                <h2 className="card-title mb-4">Send Campaign</h2>

                <div className="card-actions justify-between">
                  <button
                    onClick={() => setShowTestModal(true)}
                    className="btn btn-outline"
                  >
                    Send Test Email
                  </button>
                  <button
                    onClick={handleSendCampaign}
                    className="btn btn-success"
                    disabled={loading || !uploadSummary}
                  >
                    {loading ? (
                      <span className="loading loading-spinner"></span>
                    ) : (
                      'Send Campaign'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="modal modal-open">
          <div className="modal-box max-w-2xl">
            <h3 className="font-bold text-lg mb-4">Email Preview</h3>
            <div
              className="prose max-w-none"
              dangerouslySetInnerHTML={{
                __html: formData.markdownTemplate,
              }}
            />
            <div className="modal-action">
              <button onClick={() => setShowPreview(false)} className="btn">
                Close
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setShowPreview(false)}></div>
        </div>
      )}

      {/* Test Email Modal */}
      {showTestModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Send Test Email</h3>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Test Email Address</span>
              </label>
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="input input-bordered"
                placeholder="test@example.com"
              />
            </div>
            <div className="modal-action">
              <button
                onClick={() => setShowTestModal(false)}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={handleSendTest}
                className="btn btn-primary"
                disabled={sendingTest || !testEmail}
              >
                {sendingTest ? (
                  <span className="loading loading-spinner"></span>
                ) : (
                  'Send Test'
                )}
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setShowTestModal(false)}></div>
        </div>
      )}
    </div>
  );
}
