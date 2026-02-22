/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  RotateCcw, 
  Hand, 
  Bot, 
  Info, 
  ChevronRight,
  AlertCircle,
  Dices
} from 'lucide-react';
import { Card, Suit, GameState, GameStatus } from './types';
import { createDeck, getSuitColor, getSuitSymbol, SUITS, SUIT_NAMES_CN } from './constants';

export default function App() {
  const [state, setState] = useState<GameState>({
    deck: [],
    playerHand: [],
    aiHand: [],
    discardPile: [],
    currentSuit: null,
    turn: 'player',
    status: 'idle',
    winner: null,
    lastAction: '欢迎来到嘉文疯狂八点❤️！'
  });

  const [isDealing, setIsDealing] = useState(false);

  // Initialize Game
  const initGame = useCallback(() => {
    const fullDeck = createDeck();
    const playerHand = fullDeck.splice(0, 8);
    const aiHand = fullDeck.splice(0, 8);
    
    // Ensure the first discard is not an 8 for simplicity, or handle it
    let firstDiscard = fullDeck.pop()!;
    while (firstDiscard.rank === '8') {
      fullDeck.unshift(firstDiscard);
      firstDiscard = fullDeck.pop()!;
    }

    setState({
      deck: fullDeck,
      playerHand,
      aiHand,
      discardPile: [firstDiscard],
      currentSuit: firstDiscard.suit,
      turn: 'player',
      status: 'playing',
      winner: null,
      lastAction: '游戏开始！轮到你了。'
    });
    setIsDealing(true);
    setTimeout(() => setIsDealing(false), 1500);
  }, []);

  // Check if a card can be played
  const canPlay = (card: Card, currentDiscard: Card, currentSuit: Suit | null) => {
    if (card.rank === '8') return true;
    return card.suit === currentSuit || card.rank === currentDiscard.rank;
  };

  // Player plays a card
  const playCard = (cardId: string) => {
    if (state.turn !== 'player' || state.status !== 'playing') return;

    const card = state.playerHand.find(c => c.id === cardId);
    if (!card) return;

    const topDiscard = state.discardPile[state.discardPile.length - 1];
    if (!canPlay(card, topDiscard, state.currentSuit)) {
      setState(prev => ({ ...prev, lastAction: "你不能出这张牌！" }));
      return;
    }

    const newPlayerHand = state.playerHand.filter(c => c.id !== cardId);
    const newDiscardPile = [...state.discardPile, card];

    if (newPlayerHand.length === 0) {
      setState(prev => ({
        ...prev,
        playerHand: newPlayerHand,
        discardPile: newDiscardPile,
        status: 'game_over',
        winner: 'player',
        lastAction: '恭喜！你赢了！'
      }));
      return;
    }

    if (card.rank === '8') {
      setState(prev => ({
        ...prev,
        playerHand: newPlayerHand,
        discardPile: newDiscardPile,
        status: 'choosing_suit',
        lastAction: '你出了一个 8！请选择一个新花色。'
      }));
    } else {
      setState(prev => ({
        ...prev,
        playerHand: newPlayerHand,
        discardPile: newDiscardPile,
        currentSuit: card.suit,
        turn: 'ai',
        lastAction: `你出了 ${SUIT_NAMES_CN[card.suit]} ${card.rank}。轮到 AI 了。`
      }));
    }
  };

  // Choose suit after playing an 8
  const selectSuit = (suit: Suit) => {
    setState(prev => ({
      ...prev,
      currentSuit: suit,
      status: 'playing',
      turn: 'ai',
      lastAction: `你选择了 ${SUIT_NAMES_CN[suit]}。轮到 AI 了。`
    }));
  };

  // Draw a card
  const drawCard = (target: 'player' | 'ai') => {
    if (state.status !== 'playing' || state.turn !== target) return;

    if (state.deck.length === 0) {
      setState(prev => ({
        ...prev,
        turn: target === 'player' ? 'ai' : 'player',
        lastAction: `牌堆已空！${target === 'player' ? '你' : 'AI'} 的回合被跳过。`
      }));
      return;
    }

    const newDeck = [...state.deck];
    const drawnCard = newDeck.pop()!;
    
    if (target === 'player') {
      setState(prev => ({
        ...prev,
        deck: newDeck,
        playerHand: [...prev.playerHand, drawnCard],
        lastAction: '你摸了一张牌。'
      }));
    } else {
      setState(prev => ({
        ...prev,
        deck: newDeck,
        aiHand: [...prev.aiHand, drawnCard],
        lastAction: 'AI 摸了一张牌。'
      }));
    }
  };

  // AI Logic
  useEffect(() => {
    if (state.turn === 'ai' && state.status === 'playing' && !isDealing) {
      const timer = setTimeout(() => {
        const topDiscard = state.discardPile[state.discardPile.length - 1];
        const playableCards = state.aiHand.filter(c => canPlay(c, topDiscard, state.currentSuit));

        if (playableCards.length > 0) {
          // AI Strategy: Play a non-8 if possible, otherwise play an 8
          const nonEight = playableCards.find(c => c.rank !== '8');
          const cardToPlay = nonEight || playableCards[0];
          
          const newAiHand = state.aiHand.filter(c => c.id !== cardToPlay.id);
          const newDiscardPile = [...state.discardPile, cardToPlay];

          if (newAiHand.length === 0) {
            setState(prev => ({
              ...prev,
              aiHand: newAiHand,
              discardPile: newDiscardPile,
              status: 'game_over',
              winner: 'ai',
              lastAction: 'AI 赢了！下次好运。'
            }));
            return;
          }

          if (cardToPlay.rank === '8') {
            // AI chooses the suit it has the most of
            const suitCounts = newAiHand.reduce((acc, c) => {
              acc[c.suit] = (acc[c.suit] || 0) + 1;
              return acc;
            }, {} as Record<Suit, number>);
            
            const bestSuit = (Object.keys(suitCounts) as Suit[]).reduce((a, b) => 
              (suitCounts[a] || 0) > (suitCounts[b] || 0) ? a : b
            , 'hearts' as Suit);

            setState(prev => ({
              ...prev,
              aiHand: newAiHand,
              discardPile: newDiscardPile,
              currentSuit: bestSuit,
              turn: 'player',
              lastAction: `AI 出了一个 8 并选择了 ${SUIT_NAMES_CN[bestSuit]}。轮到你了。`
            }));
          } else {
            setState(prev => ({
              ...prev,
              aiHand: newAiHand,
              discardPile: newDiscardPile,
              currentSuit: cardToPlay.suit,
              turn: 'player',
              lastAction: `AI 出了 ${SUIT_NAMES_CN[cardToPlay.suit]} ${cardToPlay.rank}。轮到你了。`
            }));
          }
        } else {
          // AI must draw
          if (state.deck.length > 0) {
            drawCard('ai');
            // After drawing, AI might be able to play, but for simplicity we'll end turn or let it try again
            // Actually, in Crazy Eights, usually you draw and if you can play you play, or turn ends.
            // Let's make AI draw and then turn passes to player for simplicity, or AI tries again.
            // Standard rule: draw one, if playable play it, else turn ends.
            setState(prev => ({ ...prev, turn: 'player', lastAction: 'AI 摸了一张牌并过牌。' }));
          } else {
            setState(prev => ({ ...prev, turn: 'player', lastAction: 'AI 跳过了回合（没有牌可以摸了）。' }));
          }
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state.turn, state.status, isDealing]);

  return (
    <div className="min-h-screen bg-[#1a2e1a] text-white font-sans selection:bg-emerald-500/30 overflow-hidden flex flex-col">
      {/* Header */}
      <header className="p-4 flex justify-between items-center border-b border-white/10 bg-black/20 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/20">
            <Dices className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">嘉文疯狂八点❤️</h1>
            <p className="text-[10px] uppercase tracking-widest text-emerald-400 font-semibold">标准 52 张牌版</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-xs text-white/50 uppercase tracking-wider">状态</span>
            <span className="text-sm font-medium flex items-center gap-2">
              {state.turn === 'player' ? (
                <><Hand className="w-4 h-4 text-emerald-400" /> 你的回合</>
              ) : (
                <><Bot className="w-4 h-4 text-blue-400" /> AI 思考中...</>
              )}
            </span>
          </div>
          <button 
            onClick={initGame}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="重新开始"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative p-4 md:p-8 flex flex-col items-center justify-between max-w-7xl mx-auto w-full">
        
        {/* AI Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-1 bg-black/30 rounded-full border border-white/5">
            <Bot className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-medium uppercase tracking-widest">对手 ({state.aiHand.length})</span>
          </div>
          <div className="flex justify-center -space-x-8 md:-space-x-12 h-32 md:h-44">
            <AnimatePresence>
              {state.aiHand.map((card, i) => (
                <motion.div
                  key={card.id}
                  initial={{ y: -100, opacity: 0, rotate: -10 }}
                  animate={{ y: 0, opacity: 1, rotate: (i - (state.aiHand.length - 1) / 2) * 5 }}
                  exit={{ y: -100, opacity: 0 }}
                  className="w-20 md:w-28 h-28 md:h-40 bg-gradient-to-br from-blue-700 to-blue-900 rounded-lg border-2 border-white/20 shadow-xl flex items-center justify-center overflow-hidden"
                >
                  <div className="w-full h-full opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] flex items-center justify-center">
                    <Dices className="w-12 h-12" />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Center: Deck and Discard Pile */}
        <div className="flex flex-col md:flex-row items-center gap-8 md:gap-16 my-8">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => drawCard('player')}
              disabled={state.turn !== 'player' || state.status !== 'playing' || state.deck.length === 0}
              className={`relative group ${state.turn === 'player' && state.status === 'playing' ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
            >
              <div className="w-24 md:w-32 h-36 md:h-48 bg-gradient-to-br from-emerald-700 to-emerald-900 rounded-xl border-2 border-white/30 shadow-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
                <div className="text-center">
                  <RotateCcw className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <span className="text-lg font-bold">{state.deck.length}</span>
                </div>
              </div>
              {/* Stack effect */}
              <div className="absolute -bottom-1 -right-1 w-full h-full bg-emerald-800/50 rounded-xl -z-10 border border-white/10" />
              <div className="absolute -bottom-2 -right-2 w-full h-full bg-emerald-900/50 rounded-xl -z-20 border border-white/10" />
            </button>
            <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">摸牌堆</span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-24 md:w-32 h-36 md:h-48">
              <AnimatePresence mode="popLayout">
                {state.discardPile.slice(-1).map((card) => (
                  <motion.div
                    key={card.id}
                    initial={{ scale: 1.5, rotate: 45, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    className="absolute inset-0 bg-white rounded-xl border-2 border-slate-200 shadow-2xl flex flex-col p-2 md:p-3 text-slate-900"
                  >
                    <div className={`text-lg md:text-2xl font-bold leading-none ${getSuitColor(card.suit)}`}>
                      {card.rank}
                    </div>
                    <div className={`text-xl md:text-3xl self-start ${getSuitColor(card.suit)}`}>
                      {getSuitSymbol(card.suit)}
                    </div>
                    <div className="flex-1 flex items-center justify-center">
                      <div className={`text-4xl md:text-6xl ${getSuitColor(card.suit)} opacity-20`}>
                        {getSuitSymbol(card.suit)}
                      </div>
                    </div>
                    <div className={`text-xl md:text-3xl self-end rotate-180 ${getSuitColor(card.suit)}`}>
                      {getSuitSymbol(card.suit)}
                    </div>
                    <div className={`text-lg md:text-2xl font-bold leading-none self-end rotate-180 ${getSuitColor(card.suit)}`}>
                      {card.rank}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">当前花色：</span>
              <span className={`text-sm font-bold ${state.currentSuit ? getSuitColor(state.currentSuit) : ''} bg-white/10 px-2 py-0.5 rounded`}>
                {state.currentSuit ? getSuitSymbol(state.currentSuit) : '无'}
              </span>
            </div>
          </div>
        </div>

        {/* Player Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-1 bg-black/30 rounded-full border border-white/5">
            <Hand className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-medium uppercase tracking-widest">你的手牌 ({state.playerHand.length})</span>
          </div>
          <div className="flex justify-center -space-x-6 md:-space-x-10 h-36 md:h-52 w-full overflow-x-auto pb-4 px-8 scrollbar-hide">
            <AnimatePresence>
              {state.playerHand.map((card, i) => {
                const playable = canPlay(card, state.discardPile[state.discardPile.length - 1], state.currentSuit);
                return (
                  <motion.button
                    key={card.id}
                    layout
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ 
                      y: 0, 
                      opacity: 1, 
                      rotate: (i - (state.playerHand.length - 1) / 2) * 3,
                      scale: playable ? 1 : 0.95
                    }}
                    whileHover={{ y: -20, scale: 1.05, zIndex: 50 }}
                    onClick={() => playCard(card.id)}
                    disabled={state.turn !== 'player' || state.status !== 'playing'}
                    className={`relative w-24 md:w-32 h-36 md:h-48 bg-white rounded-xl border-2 shadow-xl flex flex-col p-2 md:p-3 text-slate-900 transition-all shrink-0
                      ${playable ? 'border-emerald-400 ring-4 ring-emerald-400/20' : 'border-slate-200 opacity-80 grayscale-[0.5]'}
                      ${state.turn !== 'player' ? 'cursor-not-allowed' : 'cursor-pointer'}
                    `}
                  >
                    <div className={`text-lg md:text-2xl font-bold leading-none ${getSuitColor(card.suit)}`}>
                      {card.rank}
                    </div>
                    <div className={`text-xl md:text-3xl self-start ${getSuitColor(card.suit)}`}>
                      {getSuitSymbol(card.suit)}
                    </div>
                    <div className="flex-1 flex items-center justify-center">
                      <div className={`text-4xl md:text-6xl ${getSuitColor(card.suit)} opacity-20`}>
                        {getSuitSymbol(card.suit)}
                      </div>
                    </div>
                    <div className={`text-xl md:text-3xl self-end rotate-180 ${getSuitColor(card.suit)}`}>
                      {getSuitSymbol(card.suit)}
                    </div>
                    <div className={`text-lg md:text-2xl font-bold leading-none self-end rotate-180 ${getSuitColor(card.suit)}`}>
                      {card.rank}
                    </div>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Action Bar / Status */}
      <footer className="p-4 bg-black/40 backdrop-blur-md border-t border-white/10 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm font-medium">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              <Info className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-white/80 italic">"{state.lastAction}"</span>
          </div>
          
          <div className="flex items-center gap-6 text-[10px] uppercase tracking-[0.2em] font-bold text-white/40">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              实时游戏
            </div>
            <div>规则：8 是万能牌</div>
          </div>
        </div>
      </footer>

      {/* Overlays */}
      <AnimatePresence>
        {/* Start Screen */}
        {state.status === 'idle' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-6"
          >
            <div className="max-w-md w-full text-center space-y-8">
              <motion.div
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="w-24 h-24 bg-emerald-600 rounded-3xl mx-auto flex items-center justify-center shadow-2xl shadow-emerald-500/20 rotate-12">
                  <Dices className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-5xl font-black tracking-tighter italic">嘉文疯狂八点❤️</h2>
                <p className="text-white/60 text-lg">经典的纸牌游戏，集技巧、策略和运气于一身。</p>
              </motion.div>

              <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={initGame}
                  className="group relative px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xl rounded-2xl transition-all flex items-center justify-center gap-3 overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  立即开始 <ChevronRight className="w-6 h-6" />
                </button>
                <div className="flex items-center justify-center gap-8 pt-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">8</div>
                    <div className="text-[10px] uppercase tracking-widest text-white/40">每人手牌</div>
                  </div>
                  <div className="w-px h-8 bg-white/10" />
                  <div className="text-center">
                    <div className="text-2xl font-bold">万能牌</div>
                    <div className="text-[10px] uppercase tracking-widest text-white/40">8 点</div>
                  </div>
                  <div className="w-px h-8 bg-white/10" />
                  <div className="text-center">
                    <div className="text-2xl font-bold">AI</div>
                    <div className="text-[10px] uppercase tracking-widest text-white/40">对手</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Suit Selector */}
        {state.status === 'choosing_suit' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border border-white/10 p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center space-y-6"
            >
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">选择一个新花色</h3>
                <p className="text-white/50 text-sm">你出了一个 8！请选择接下来的花色。</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {SUITS.map((suit) => (
                  <button
                    key={suit}
                    onClick={() => selectSuit(suit)}
                    className="group flex flex-col items-center gap-2 p-6 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 hover:border-white/20 transition-all"
                  >
                    <span className={`text-5xl ${getSuitColor(suit)} group-hover:scale-110 transition-transform`}>
                      {getSuitSymbol(suit)}
                    </span>
                    <span className="text-[10px] uppercase tracking-widest font-bold opacity-50">{SUIT_NAMES_CN[suit]}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Game Over */}
        {state.status === 'game_over' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="text-center space-y-8 max-w-md w-full"
            >
              <div className="space-y-4">
                <div className={`w-24 h-24 rounded-3xl mx-auto flex items-center justify-center shadow-2xl ${state.winner === 'player' ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-red-500 shadow-red-500/20'}`}>
                  {state.winner === 'player' ? <Trophy className="w-12 h-12 text-black" /> : <AlertCircle className="w-12 h-12 text-white" />}
                </div>
                <h2 className="text-6xl font-black tracking-tighter italic uppercase">
                  {state.winner === 'player' ? '胜利！' : '失败'}
                </h2>
                <p className="text-white/60 text-lg">
                  {state.winner === 'player' 
                    ? "你成功清空了手牌。你是疯狂 8 点冠军！" 
                    : "这次 AI 技高一筹。不要放弃！"}
                </p>
              </div>

              <button 
                onClick={initGame}
                className="w-full py-4 bg-white text-black font-black text-xl rounded-2xl hover:bg-emerald-400 transition-colors flex items-center justify-center gap-3"
              >
                <RotateCcw className="w-6 h-6" /> 再玩一次
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
