import { create } from 'zustand';
import { v4 as randomId } from '../utils/id';
import { sendChatMessage } from '../services/api';
import type { AppState, ChatMessage, Timeframe } from '../types';

export const useAppStore = create<AppState>((set, get) => ({
  sessionId:          `sess_${Date.now()}`,
  messages:           [],
  currentAnalysis:    null,
  selectedIndicators: ['RSI', 'MACD', 'BB'],
  selectedStrategy:   null,
  selectedTimeframe:  '1Day',
  selectedSymbol:     null,
  isLoading:          false,
  sidebarOpen:        true,
  livePrice:          {},

  sendMessage: async (text: string) => {
    const { sessionId, selectedIndicators, selectedStrategy, selectedTimeframe, selectedSymbol } = get();

    const userMsg: ChatMessage = {
      id: randomId(), role: 'user', content: text, timestamp: new Date(),
    };
    const loadingMsg: ChatMessage = {
      id: randomId(), role: 'assistant', content: '', timestamp: new Date(), loading: true,
    };

    set(s => ({ messages: [...s.messages, userMsg, loadingMsg], isLoading: true }));

    try {
      const result = await sendChatMessage(text, sessionId, {
        symbol:     selectedSymbol,
        timeframe:  selectedTimeframe,
        indicators: selectedIndicators,
        strategy:   selectedStrategy,
      });

      const assistantMsg: ChatMessage = {
        id:           loadingMsg.id,
        role:         'assistant',
        content:      result.text,
        timestamp:    new Date(),
        analysisData: result.analysisData || undefined,
        loading:      false,
      };

      set(s => ({
        messages:        s.messages.map(m => m.id === loadingMsg.id ? assistantMsg : m),
        currentAnalysis: result.analysisData || s.currentAnalysis,
        isLoading:       false,
        selectedSymbol:  result.analysisData?.symbol || s.selectedSymbol,
      }));
    } catch (err) {
      const errorMsg: ChatMessage = {
        id:        loadingMsg.id,
        role:      'assistant',
        content:   `Error: ${(err as Error).message}. Verifica que el backend esté corriendo en puerto 3001.`,
        timestamp: new Date(),
        loading:   false,
      };
      set(s => ({
        messages:  s.messages.map(m => m.id === loadingMsg.id ? errorMsg : m),
        isLoading: false,
      }));
    }
  },

  setIndicators:   (inds)    => set({ selectedIndicators: inds }),
  setStrategy:     (s)       => set({ selectedStrategy: s }),
  setTimeframe:    (tf)      => set({ selectedTimeframe: tf }),
  setSymbol:       (s)       => set({ selectedSymbol: s }),
  toggleSidebar:   ()        => set(s => ({ sidebarOpen: !s.sidebarOpen })),
  updateLivePrice: (sym, px) => set(s => ({ livePrice: { ...s.livePrice, [sym]: px } })),
  clearMessages:   ()        => set({ messages: [], currentAnalysis: null }),
}));
