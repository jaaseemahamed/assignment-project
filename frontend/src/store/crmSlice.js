import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE_URL = 'http://localhost:8000';

// Asynchronous Thunks
export const fetchHcps = createAsyncThunk('crm/fetchHcps', async (_, { rejectWithValue }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/hcps`);
    if (!response.ok) throw new Error('Failed to fetch HCPs');
    return await response.json();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const fetchHcpDetails = createAsyncThunk('crm/fetchHcpDetails', async (hcpId, { rejectWithValue }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/hcps/${hcpId}`);
    if (!response.ok) throw new Error('Failed to fetch HCP details');
    return await response.json();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const fetchInteractions = createAsyncThunk('crm/fetchInteractions', async (_, { rejectWithValue }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/interactions`);
    if (!response.ok) throw new Error('Failed to fetch interactions');
    return await response.json();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const fetchFollowups = createAsyncThunk('crm/fetchFollowups', async (_, { rejectWithValue }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/followups`);
    if (!response.ok) throw new Error('Failed to fetch follow-ups');
    return await response.json();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const submitStructuredInteraction = createAsyncThunk(
  'crm/submitStructuredInteraction',
  async (formData, { dispatch, rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/interactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Failed to submit interaction');
      }
      const data = await response.json();
      // Refresh database records
      dispatch(fetchInteractions());
      if (formData.hcp_id) {
        dispatch(fetchHcpDetails(formData.hcp_id));
      }
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const sendAgentMessage = createAsyncThunk(
  'crm/sendAgentMessage',
  async ({ message, hcpId, stateDraft }, { dispatch, rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          hcp_id: hcpId,
          state_draft: stateDraft || null
        }),
      });
      if (!response.ok) throw new Error('Failed to process message with AI Agent');
      const data = await response.json();
      
      // If the agent finalized a tool execution, refresh lists
      if (data.finalized) {
        dispatch(fetchInteractions());
        dispatch(fetchFollowups());
        if (hcpId) {
          dispatch(fetchHcpDetails(hcpId));
        }
      }
      return {
        userMessage: message,
        reply: data.reply,
        logs: data.logs || [],
        draft: data.draft || null
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const generateBrief = createAsyncThunk(
  'crm/generateBrief',
  async (hcpId, { dispatch, rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/briefs/${hcpId}`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to generate detailing brief');
      const data = await response.json();
      dispatch(fetchHcpDetails(hcpId));
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const editInteractionField = createAsyncThunk(
  'crm/editInteractionField',
  async ({ interactionId, fieldName, newValue, hcpId }, { dispatch, rejectWithValue }) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/interactions/${interactionId}?field_name=${fieldName}&new_value=${encodeURIComponent(newValue)}`,
        { method: 'PUT' }
      );
      if (!response.ok) throw new Error('Failed to edit interaction');
      const data = await response.json();
      dispatch(fetchInteractions());
      if (hcpId) {
        dispatch(fetchHcpDetails(hcpId));
      }
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  hcps: [],
  selectedHcpId: null,
  hcpDetails: {
    profile: null,
    interactions: [],
    followups: [],
    briefs: []
  },
  interactions: [],
  followups: [],
  chatMessages: [
    {
      role: 'assistant',
      content: 'Hello, Dr. Vance is currently selected. I am your CRM AI Co-Pilot. I can help you log interactions, update summaries, look up medical preferences, schedule follow-ups, and generate clinical detailing briefs.\n\nTry telling me: *"Just met with Dr. Vance in her office. Receptive to Cardiotrin, but asked about renal safety in geriatric patients. Send her the phase 3 renal trial sheet and schedule a quick check-in next Tuesday at 2 PM."*'
    }
  ],
  agentDraft: null,
  agentLogs: [],
  loading: {
    hcps: false,
    details: false,
    submit: false,
    chat: false,
    brief: false
  },
  error: null
};

const crmSlice = createSlice({
  name: 'crm',
  initialState,
  reducers: {
    selectHcp: (state, action) => {
      state.selectedHcpId = action.payload;
    },
    clearChat: (state) => {
      state.chatMessages = [
        {
          role: 'assistant',
          content: 'Chat history cleared. How can I assist you with HCP interactions now?'
        }
      ];
      state.agentLogs = [];
      state.agentDraft = null;
    },
    updateAgentDraft: (state, action) => {
      state.agentDraft = { ...state.agentDraft, ...action.payload };
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch HCPs
      .addCase(fetchHcps.pending, (state) => {
        state.loading.hcps = true;
      })
      .addCase(fetchHcps.fulfilled, (state, action) => {
        state.loading.hcps = false;
        state.hcps = action.payload;
        if (!state.selectedHcpId && action.payload.length > 0) {
          state.selectedHcpId = action.payload[0].id;
        }
      })
      .addCase(fetchHcps.rejected, (state, action) => {
        state.loading.hcps = false;
        state.error = action.payload;
      })

      // Fetch HCP Details
      .addCase(fetchHcpDetails.pending, (state) => {
        state.loading.details = true;
      })
      .addCase(fetchHcpDetails.fulfilled, (state, action) => {
        state.loading.details = false;
        state.hcpDetails = action.payload;
      })
      .addCase(fetchHcpDetails.rejected, (state, action) => {
        state.loading.details = false;
        state.error = action.payload;
      })

      // Fetch Interactions
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.interactions = action.payload;
      })

      // Fetch Followups
      .addCase(fetchFollowups.fulfilled, (state, action) => {
        state.followups = action.payload;
      })

      // Submit Structured Form
      .addCase(submitStructuredInteraction.pending, (state) => {
        state.loading.submit = true;
      })
      .addCase(submitStructuredInteraction.fulfilled, (state) => {
        state.loading.submit = false;
      })
      .addCase(submitStructuredInteraction.rejected, (state, action) => {
        state.loading.submit = false;
        state.error = action.payload;
      })

      // Send Agent Chat Message
      .addCase(sendAgentMessage.pending, (state) => {
        state.loading.chat = true;
      })
      .addCase(sendAgentMessage.fulfilled, (state, action) => {
        state.loading.chat = false;
        // Push user message
        state.chatMessages.push({ role: 'user', content: action.payload.userMessage });
        // Push assistant response
        state.chatMessages.push({ role: 'assistant', content: action.payload.reply });
        // Update logs and draft
        state.agentLogs = [...state.agentLogs, ...action.payload.logs];
        if (action.payload.draft) {
          state.agentDraft = action.payload.draft;
        }
      })
      .addCase(sendAgentMessage.rejected, (state, action) => {
        state.loading.chat = false;
        state.error = action.payload;
      })

      // Generate Scientific Detailing Brief
      .addCase(generateBrief.pending, (state) => {
        state.loading.brief = true;
      })
      .addCase(generateBrief.fulfilled, (state) => {
        state.loading.brief = false;
      })
      .addCase(generateBrief.rejected, (state, action) => {
        state.loading.brief = false;
        state.error = action.payload;
      });
  }
});

export const { selectHcp, clearChat, updateAgentDraft } = crmSlice.actions;
export default crmSlice.reducer;
