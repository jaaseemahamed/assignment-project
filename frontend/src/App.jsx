import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchHcps, 
  fetchHcpDetails, 
  fetchInteractions, 
  fetchFollowups, 
  selectHcp, 
  submitStructuredInteraction, 
  sendAgentMessage, 
  generateBrief, 
  editInteractionField,
  clearChat
} from './store/crmSlice';
import { 
  Users, 
  MessageSquare, 
  FileText, 
  Calendar, 
  Activity, 
  Send, 
  Cpu, 
  CheckCircle, 
  Play, 
  Clock, 
  ThumbsUp, 
  MapPin, 
  Mail, 
  Phone, 
  Plus,
  RefreshCw,
  Search,
  BookOpen
} from 'lucide-react';

function App() {
  const dispatch = useDispatch();
  
  // Selectors from Redux State
  const { 
    hcps, 
    selectedHcpId, 
    hcpDetails, 
    interactions, 
    followups, 
    chatMessages, 
    agentDraft, 
    agentLogs, 
    loading 
  } = useSelector(state => state.crm);

  // Local Component State
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' or 'form'
  const [chatInput, setChatInput] = useState('');
  const [formState, setFormState] = useState({
    interaction_type: 'In-person',
    summary: '',
    products: 'Cardiotrin',
    sentiment: 'Neutral',
    notes: ''
  });
  const [showFormSuccess, setShowFormSuccess] = useState(false);
  const chatEndRef = useRef(null);

  // Initial Data Fetch
  useEffect(() => {
    dispatch(fetchHcps());
    dispatch(fetchInteractions());
    dispatch(fetchFollowups());
  }, [dispatch]);

  // Fetch details whenever selected HCP changes
  useEffect(() => {
    if (selectedHcpId) {
      dispatch(fetchHcpDetails(selectedHcpId));
    }
  }, [selectedHcpId, dispatch]);

  // Scroll chat to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Handle HCP select dropdown/list click
  const handleSelectHcp = (id) => {
    dispatch(selectHcp(id));
  };

  // Submit Structured Form
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formState.summary.trim()) return;

    const payload = {
      hcp_id: selectedHcpId,
      ...formState
    };

    dispatch(submitStructuredInteraction(payload)).then((res) => {
      if (!res.error) {
        setShowFormSuccess(true);
        setFormState({
          interaction_type: 'In-person',
          summary: '',
          products: 'Cardiotrin',
          sentiment: 'Neutral',
          notes: ''
        });
        setTimeout(() => setShowFormSuccess(false), 4000);
      }
    });
  };

  // Submit Conversational Agent Message
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    dispatch(sendAgentMessage({
      message: chatInput,
      hcpId: selectedHcpId,
      stateDraft: agentDraft
    }));
    setChatInput('');
  };

  // Tool 3: Trigger direct inline Edit via backend Tool
  const handleTriggerEdit = (fieldName, currentValue) => {
    const newValue = prompt(`Edit the interaction [${fieldName}] field:`, currentValue);
    if (newValue === null) return; // user cancelled

    // Find the latest interaction for the active HCP
    const latestInt = hcpDetails.interactions[0];
    if (latestInt) {
      dispatch(editInteractionField({
        interactionId: latestInt.id,
        fieldName,
        newValue,
        hcpId: selectedHcpId
      }));
    } else {
      alert("No interactions logged yet to edit. Please log one first!");
    }
  };

  // Tool 5: Trigger scientific detailing brief recommendation
  const handleTriggerGenerateBrief = () => {
    if (selectedHcpId) {
      dispatch(generateBrief(selectedHcpId));
    }
  };

  // One-click demonstrations of the 5 LangGraph Tools
  const runDemoTool = (toolIndex) => {
    const activeHCPName = hcpDetails?.profile?.name || "Dr. Elizabeth Vance";
    
    switch (toolIndex) {
      case 1: // Search HCP Profile
        dispatch(sendAgentMessage({
          message: `Search profile details and patient preferences for ${activeHCPName}`,
          hcpId: selectedHcpId,
          stateDraft: agentDraft
        }));
        break;
      case 2: // Log Interaction
        dispatch(sendAgentMessage({
          message: `Log in-person call with ${activeHCPName}. Discussed Cardiotrin efficacy. She requested clinical safety data for seniors. Sentiment: Inquisitive. Notes: Send kidney study.`,
          hcpId: selectedHcpId,
          stateDraft: agentDraft
        }));
        break;
      case 3: // Edit Interaction
        dispatch(sendAgentMessage({
          message: `Edit products in latest interaction to: Cardiotrin and Pediatrax`,
          hcpId: selectedHcpId,
          stateDraft: agentDraft
        }));
        break;
      case 4: // Schedule Follow-up
        dispatch(sendAgentMessage({
          message: `Schedule telephone follow-up for next Tuesday at 2 PM with ${activeHCPName} to discuss kidney study`,
          hcpId: selectedHcpId,
          stateDraft: agentDraft
        }));
        break;
      case 5: // Generate Detailing Brief
        dispatch(sendAgentMessage({
          message: `Generate medical detailing brief and talking points for Dr. ${activeHCPName.split(' ').pop()}`,
          hcpId: selectedHcpId,
          stateDraft: agentDraft
        }));
        break;
      default:
        break;
    }
  };

  // KPI Calculations
  const totalHcps = hcps.length;
  const loggedInteractions = interactions.length;
  const scheduledTasks = followups.filter(f => f.status === 'Pending').length;
  const recentBriefs = hcps.reduce((acc, h) => acc + (h.preferences ? 1 : 0), 0);

  return (
    <div className="app-container">
      {/* 1. Header Bar */}
      <header className="header">
        <div className="brand-section">
          <div className="logo-icon">AI</div>
          <div className="logo-text">
            <h1>BioSphere CRM</h1>
            <span>AI-First HCP Engagement System</span>
          </div>
        </div>
        <div className="header-meta">
          <div className="badge">
            <span className="badge-pulse"></span>
            <span>LangGraph Agent Active</span>
          </div>
          <div className="badge" style={{ backgroundColor: 'rgba(6, 182, 212, 0.15)', borderColor: 'rgba(6, 182, 212, 0.3)', color: '#a5f3fc' }}>
            <span>Model: gemma2-9b-it</span>
          </div>
        </div>
      </header>

      {/* 2. KPI Summary Cards Grid */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-info">
            <h3>Total Managed HCPs</h3>
            <div className="kpi-value">{totalHcps}</div>
            <div className="kpi-desc">Physicians in territory</div>
          </div>
          <div className="kpi-icon primary">
            <Users size={20} />
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-info">
            <h3>Logged Interactions</h3>
            <div className="kpi-value">{loggedInteractions}</div>
            <div className="kpi-desc">Forms & Chats saved to SQL</div>
          </div>
          <div className="kpi-icon success">
            <Activity size={20} />
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-info">
            <h3>Scheduled Follow-Ups</h3>
            <div className="kpi-value">{scheduledTasks}</div>
            <div className="kpi-desc">Pending tasks in calendar</div>
          </div>
          <div className="kpi-icon warning">
            <Calendar size={20} />
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-info">
            <h3>Detailing Strategies</h3>
            <div className="kpi-value">{hcpDetails?.briefs?.length || 0}</div>
            <div className="kpi-desc">Tailored briefing guidelines</div>
          </div>
          <div className="kpi-icon info">
            <BookOpen size={20} />
          </div>
        </div>
      </section>

      {/* 3. Main Split Workspace */}
      <main className="main-workspace">
        {/* Left Side: HCP List & Clinical Info Panel */}
        <aside className="hcp-panel">
          {/* Panel Card: HCP Selector */}
          <div className="panel-card">
            <h2 className="panel-title">
              <Users size={16} />
              <span>Target HCP Directory</span>
            </h2>
            <div className="hcp-list">
              {loading.hcps ? (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1rem' }}>Loading directories...</div>
              ) : (
                hcps.map(hcp => (
                  <div 
                    key={hcp.id} 
                    className={`hcp-item ${selectedHcpId === hcp.id ? 'active' : ''}`}
                    onClick={() => handleSelectHcp(hcp.id)}
                  >
                    <div className="hcp-avatar">
                      {hcp.name.split(' ').slice(-1)[0][0]}
                    </div>
                    <div className="hcp-meta">
                      <div className="hcp-name">{hcp.name}</div>
                      <div className="hcp-specialty">{hcp.specialty} • {hcp.hospital.split(' ').slice(0, 2).join(' ')}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Panel Card: Clinical Profile Details */}
          {hcpDetails.profile && (
            <div className="panel-card">
              <h2 className="panel-title">
                <Activity size={16} />
                <span>Physician Preferences</span>
              </h2>
              <div className="profile-details">
                <div className="profile-header">
                  <span className="profile-hcp-name">{hcpDetails.profile.name}</span>
                  <span className="profile-tag">{hcpDetails.profile.specialty}</span>
                </div>
                
                <div className="profile-row">
                  <span className="profile-label"><MapPin size={10} style={{marginRight:'3px', display:'inline'}}/> Medical Affiliation</span>
                  <span className="profile-value">{hcpDetails.profile.hospital}</span>
                </div>

                <div className="profile-row">
                  <span className="profile-label"><Mail size={10} style={{marginRight:'3px', display:'inline'}}/> Contact Email</span>
                  <span className="profile-value">{hcpDetails.profile.email}</span>
                </div>

                <div className="profile-row">
                  <span className="profile-label"><Clock size={10} style={{marginRight:'3px', display:'inline'}}/> Scientific Engagement Profile</span>
                  <span className="profile-value preference">"{hcpDetails.profile.preferences}"</span>
                </div>

                <div className="profile-row">
                  <span className="profile-label">Last Visited Date</span>
                  <span className="profile-value" style={{ fontWeight: 600 }}>{hcpDetails.profile.last_interaction_date || "No meetings logged"}</span>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Side: Log Interaction Screen & Tools Console */}
        <section className="actions-workspace">
          {/* Action Tabs Nav */}
          <nav className="tabs-nav">
            <button 
              className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              <MessageSquare size={16} />
              <span>Log via AI Chat Copilot</span>
            </button>
            <button 
              className={`tab-btn ${activeTab === 'form' ? 'active' : ''}`}
              onClick={() => setActiveTab('form')}
            >
              <FileText size={16} />
              <span>Log via Structured Form</span>
            </button>
          </nav>

          {/* TAB A: CONVERSATIONAL CHAT INTERFACE */}
          {activeTab === 'chat' && (
            <>
              {/* 5-Tools Instant Demo Controller Row */}
              <div className="panel-card" style={{ border: '1px solid rgba(99, 102, 241, 0.2)', background: 'rgba(99, 102, 241, 0.02)' }}>
                <h3 className="panel-title" style={{ color: 'var(--color-primary)', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>
                  <Cpu size={14} />
                  <span>Interactive LangGraph Tool Demo Console</span>
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button onClick={() => runDemoTool(1)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                    <Play size={10} style={{ marginRight: '4px' }} /> Tool 1: Search Profile
                  </button>
                  <button onClick={() => runDemoTool(2)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                    <Play size={10} style={{ marginRight: '4px' }} /> Tool 2: Log Meeting
                  </button>
                  <button onClick={() => runDemoTool(3)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                    <Play size={10} style={{ marginRight: '4px' }} /> Tool 3: Edit Record
                  </button>
                  <button onClick={() => runDemoTool(4)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                    <Play size={10} style={{ marginRight: '4px' }} /> Tool 4: Schedule Task
                  </button>
                  <button onClick={() => runDemoTool(5)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                    <Play size={10} style={{ marginRight: '4px' }} /> Tool 5: Generate Brief
                  </button>
                </div>
              </div>

              {/* Chat Window */}
              <div className="chat-container">
                <div className="chat-history">
                  {chatMessages.map((msg, index) => (
                    <div key={index} className={`chat-msg ${msg.role}`}>
                      <div style={{ whiteSpace: 'pre-line' }}>{msg.content}</div>
                    </div>
                  ))}
                  {loading.chat && (
                    <div className="chat-msg assistant" style={{ fontStyle: 'italic', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <RefreshCw size={14} className="badge-pulse" style={{ animation: 'spin 2s linear infinite' }} />
                      <span>LangGraph agent thinking and running tools...</span>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
                
                <form onSubmit={handleSendMessage} className="chat-input-bar">
                  <input 
                    type="text" 
                    placeholder={`Instruct the agent, e.g. "Spoke with Dr. Vance about Cardiotrin..."`}
                    className="chat-input"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={loading.chat}
                  />
                  <button type="submit" className="btn" disabled={loading.chat || !chatInput.trim()}>
                    <Send size={16} />
                    <span>Send</span>
                  </button>
                  <button type="button" onClick={() => dispatch(clearChat())} className="btn btn-secondary">
                    Clear
                  </button>
                </form>
              </div>

              {/* LIVE LANGGRAPH AGENT TOOL EXECUTION MONITOR */}
              <div className="agent-console">
                <div className="console-header">
                  <div className="console-title">
                    <Cpu size={14} style={{ color: '#06b6d4' }} />
                    <span>LangGraph State Graph Engine Logger</span>
                  </div>
                  <div className="console-status">
                    <span className="badge-pulse" style={{ backgroundColor: '#06b6d4' }}></span>
                    <span>Monitoring Pipeline</span>
                  </div>
                </div>
                <div className="console-body">
                  {agentLogs.length === 0 ? (
                    <div className="console-empty">
                      No tools have been triggered yet. Converse with the agent or click a "Tool Demo" button to see the LangGraph State Engine monitor and capture inputs, outputs, and SQL schemas in real time.
                    </div>
                  ) : (
                    agentLogs.map((log, index) => (
                      <div key={index} className={`log-entry ${log.status === 'success' ? 'success' : 'error'}`}>
                        <div className="log-header">
                          <span className="log-tool">▶ Calling tool: {log.tool_name}</span>
                          <span style={{ color: log.status === 'success' ? '#10b981' : '#ef4444' }}>
                            {log.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="log-desc">{log.description}</div>
                        <div style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '0.15rem' }}>
                          <strong>Arguments Passed:</strong>
                        </div>
                        <pre className="log-details">{log.input_args}</pre>
                        <div style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '0.15rem' }}>
                          <strong>Structured SQL / JSON Output:</strong>
                        </div>
                        <pre className="log-details" style={{ color: '#38bdf8' }}>{log.output_result}</pre>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB B: STRUCTURED FORM INTERFACE */}
          {activeTab === 'form' && (
            <div className="form-card">
              <h3 className="panel-title" style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
                <FileText size={18} style={{ color: 'var(--color-primary)' }} />
                <span>Log Interaction Form - Dr. {hcpDetails?.profile?.name || "Selected Physician"}</span>
              </h3>

              {showFormSuccess && (
                <div className="draft-banner" style={{ background: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(16, 185, 129, 0.4)' }}>
                  <div className="draft-banner-content">
                    <h4 style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle size={16} />
                      <span>Interaction Saved!</span>
                    </h4>
                    <p style={{ color: '#a7f3d0' }}>The clinical details have been logged inside the database ledger.</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="form-grid">
                <div className="form-group">
                  <label className="form-label">Interaction Channel</label>
                  <select 
                    className="form-select"
                    value={formState.interaction_type}
                    onChange={(e) => setFormState({...formState, interaction_type: e.target.value})}
                  >
                    <option value="In-person">In-person Visit</option>
                    <option value="Video Call">Video Call</option>
                    <option value="Phone">Phone Call</option>
                    <option value="Email">Email Communication</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Detailing Products Discussed</label>
                  <select 
                    className="form-select"
                    value={formState.products}
                    onChange={(e) => setFormState({...formState, products: e.target.value})}
                  >
                    <option value="Cardiotrin">Cardiotrin (Cardiovascular)</option>
                    <option value="Oncoblast-Z">Oncoblast-Z (Oncology)</option>
                    <option value="Pediatrax">Pediatrax (Pediatric Asthma)</option>
                    <option value="Cardiotrin, Pediatrax">Cardiotrin & Pediatrax</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated HCP Sentiment</label>
                  <select 
                    className="form-select"
                    value={formState.sentiment}
                    onChange={(e) => setFormState({...formState, sentiment: e.target.value})}
                  >
                    <option value="Neutral">Neutral / Attentive</option>
                    <option value="Positive">Positive / High Interest</option>
                    <option value="Inquisitive">Inquisitive / Asked Questions</option>
                    <option value="Negative">Negative / Unreceptive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date of Meeting</label>
                  <input type="text" className="form-input" value="Today (Auto-stamped)" disabled />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Scientific Discussion Summary</label>
                  <textarea 
                    className="form-textarea"
                    placeholder="Describe clinical efficacy discussed, doctor feedback, questions asked..."
                    value={formState.summary}
                    onChange={(e) => setFormState({...formState, summary: e.target.value})}
                    required
                  ></textarea>
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Action Items / Additional Notes</label>
                  <textarea 
                    className="form-textarea"
                    placeholder="e.g. promised to send GFR subgroup trial sheets by Friday..."
                    value={formState.notes}
                    onChange={(e) => setFormState({...formState, notes: e.target.value})}
                  ></textarea>
                </div>

                <div className="form-actions full-width">
                  <button type="submit" className="btn" disabled={loading.submit || !formState.summary.trim()}>
                    <CheckCircle size={16} />
                    <span>Log to SQL Ledger</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* 4. Bottom Segment: Historical Timeline & Scientific Briefs */}
      <section className="bottom-timeline-section">
        {/* Left Column: Historical Interaction Timeline */}
        <div className="panel-card">
          <h2 className="panel-title" style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            <Clock size={16} />
            <span>Interaction History & Action Timeline</span>
          </h2>
          <div className="timeline">
            {hcpDetails.interactions.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0', fontStyle: 'italic' }}>
                No interactions logged for this physician yet.
              </div>
            ) : (
              hcpDetails.interactions.map(interaction => {
                // Find matching followups for this interaction
                const linkedFollowups = hcpDetails.followups.filter(f => f.interaction_id === interaction.id || f.hcp_id === interaction.hcp_id);
                
                return (
                  <div key={interaction.id} className="timeline-event">
                    <div className={`timeline-badge ${interaction.sentiment?.toLowerCase() || ''}`}></div>
                    <div className="timeline-content">
                      <div className="timeline-meta">
                        <span className="timeline-date">{interaction.interaction_date}</span>
                        <span className="timeline-type">{interaction.interaction_type}</span>
                      </div>
                      <div className="timeline-summary">{interaction.summary}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="timeline-products">📌 Detailing Focus: {interaction.products || 'General'}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          Sentiment: <strong style={{ color: interaction.sentiment === 'Positive' ? '#10b981' : interaction.sentiment === 'Inquisitive' ? '#38bdf8' : '#94a3b8' }}>{interaction.sentiment}</strong>
                        </span>
                      </div>
                      
                      {interaction.notes && (
                        <div className="timeline-notes">
                          ✍️ <strong>Follow-up Notes:</strong> {interaction.notes}
                        </div>
                      )}

                      {/* Display inline modification button to demonstrate Tool 3 REST triggers */}
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.04)', paddingTop: '0.4rem' }}>
                        <button 
                          onClick={() => handleTriggerEdit('summary', interaction.summary)}
                          className="btn btn-secondary" 
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.65rem', borderRadius: '4px' }}
                        >
                          Modify Summary (Tool 3)
                        </button>
                        <button 
                          onClick={() => handleTriggerEdit('notes', interaction.notes)}
                          className="btn btn-secondary" 
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.65rem', borderRadius: '4px' }}
                        >
                          Edit Action Item (Tool 3)
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Scientific Briefs Recommendations */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', justifySpace: 'between' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <h2 className="panel-title" style={{ margin: 0, border: 'none', padding: 0 }}>
                <BookOpen size={16} />
                <span>Tool 5: AI Detailing Brief Generator</span>
              </h2>
              <button 
                onClick={handleTriggerGenerateBrief} 
                className="btn" 
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
                disabled={loading.brief}
              >
                {loading.brief ? 'Synthesizing...' : 'Generate New Brief'}
              </button>
            </div>
            
            <div className="briefs-container">
              {hcpDetails.briefs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0', fontStyle: 'italic' }}>
                  No detailing briefs generated yet. Click 'Generate New Brief' to compile historical preferences and scientific trials into customized key talking points.
                </div>
              ) : (
                hcpDetails.briefs.map(brief => (
                  <div key={brief.id} className="brief-card">
                    <div className="brief-header">
                      <span className="brief-title">Scientific Detailing Strategy • {hcpDetails.profile?.specialty}</span>
                      <span className="brief-date">Compiled: {brief.created_at}</span>
                    </div>
                    <div className="brief-points">
                      <strong>Target Talking Points:</strong>
                      <div style={{ marginTop: '0.35rem', lineHeight: '1.4' }}>{brief.talking_points}</div>
                    </div>
                    {brief.clinical_evidence && (
                      <div className="brief-evidence">
                        📚 <strong>Clinical Evidence Reference:</strong> {brief.clinical_evidence}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Follow-up Reminders at bottom of detailing */}
          {hcpDetails.followups.length > 0 && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Calendar size={12} style={{ color: 'var(--color-warning)' }} />
                <span>Territory Action Plan / Follow-up Tasks</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {hcpDetails.followups.map(task => (
                  <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(245, 158, 11, 0.02)', border: '1px solid rgba(245, 158, 11, 0.1)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#fef08a' }}>
                      ⚡ <strong>{task.title}</strong>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                      Due: {task.due_date} • <span style={{ color: '#f59e0b', fontWeight: 600 }}>{task.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default App;
