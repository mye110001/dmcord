import React, { useState, useEffect, useRef } from 'react';
import { Send, Phone, Video, Settings, Hash, Volume2, Mic, MicOff, PhoneOff, Users, Plus } from 'lucide-react';

export default function Dmcord() {
  const [messages, setMessages] = useState([
    { id: 1, user: 'Alex', avatar: '🦊', text: 'Hey everyone!', time: '12:30' },
    { id: 2, user: 'Maria', avatar: '🌸', text: 'What\'s up?', time: '12:31' },
    { id: 3, user: 'You', avatar: '🚀', text: 'Just coding something cool', time: '12:32' },
  ]);
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [callAnimation, setCallAnimation] = useState(false);
  const [muted, setMuted] = useState(false);
  const messagesEndRef = useRef(null);

  const channels = ['general', 'random', 'coding', 'music'];
  const [activeChannel, setActiveChannel] = useState('general');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (inputText.trim()) {
      setMessages([...messages, {
        id: messages.length + 1,
        user: 'You',
        avatar: '🚀',
        text: inputText,
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      }]);
      setInputText('');
      
      // Simulate typing indicator
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        setMessages(prev => [...prev, {
          id: prev.length + 1,
          user: 'Alex',
          avatar: '🦊',
          text: 'Nice! 🔥',
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        }]);
      }, 2000);
    }
  };

  const startCall = () => {
    setCallAnimation(true);
    setTimeout(() => {
      setInCall(true);
      setCallAnimation(false);
    }, 1500);
  };

  const endCall = () => {
    setInCall(false);
  };

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 overflow-hidden">
      {/* Servers Sidebar */}
      <div className="w-20 bg-gray-900 flex flex-col items-center py-4 space-y-3">
        {['🏠', '🎮', '💻', '🎨', '🎵'].map((icon, i) => (
          <div
            key={i}
            className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center text-2xl cursor-pointer hover:rounded-xl transition-all duration-300 hover:scale-110 shadow-lg hover:shadow-purple-500/50"
          >
            {icon}
          </div>
        ))}
        <div className="w-12 h-12 bg-gray-800 rounded-2xl flex items-center justify-center cursor-pointer hover:bg-green-600 hover:rounded-xl transition-all duration-300">
          <Plus size={24} />
        </div>
      </div>

      {/* Channels Sidebar */}
      <div className="w-60 bg-gray-900 border-r border-gray-800">
        <div className="p-4 border-b border-gray-800 font-bold text-lg">
          dmcord Server
        </div>
        <div className="p-3">
          <div className="text-xs text-gray-400 font-semibold mb-2 uppercase">Text Channels</div>
          {channels.map((channel) => (
            <div
              key={channel}
              onClick={() => setActiveChannel(channel)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 ${
                activeChannel === channel
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              }`}
            >
              <Hash size={20} />
              <span>{channel}</span>
            </div>
          ))}
        </div>
        
        {/* User Profile */}
        <div className="absolute bottom-0 w-60 bg-gray-950 border-t border-gray-800 p-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-sm">
              🚀
            </div>
            <div>
              <div className="text-sm font-medium">You</div>
              <div className="text-xs text-green-400">● Online</div>
            </div>
          </div>
          <Settings size={18} className="text-gray-400 cursor-pointer hover:text-white transition-colors" />
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Channel Header */}
        <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6">
          <div className="flex items-center space-x-3">
            <Hash size={24} className="text-gray-400" />
            <span className="font-semibold text-lg">{activeChannel}</span>
          </div>
          <div className="flex items-center space-x-4">
            <Phone
              size={20}
              onClick={startCall}
              className="cursor-pointer text-gray-400 hover:text-green-400 transition-all hover:scale-110"
            />
            <Video size={20} className="cursor-pointer text-gray-400 hover:text-blue-400 transition-all hover:scale-110" />
            <Users size={20} className="cursor-pointer text-gray-400 hover:text-purple-400 transition-all hover:scale-110" />
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, index) => (
            <div
              key={msg.id}
              className="flex items-start space-x-3 animate-fadeIn"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">
                {msg.avatar}
              </div>
              <div className="flex-1">
                <div className="flex items-baseline space-x-2">
                  <span className="font-semibold">{msg.user}</span>
                  <span className="text-xs text-gray-500">{msg.time}</span>
                </div>
                <div className="text-gray-300 mt-1 bg-gray-800/30 rounded-lg px-3 py-2 inline-block">
                  {msg.text}
                </div>
              </div>
            </div>
          ))}
          
          {typing && (
            <div className="flex items-start space-x-3 animate-pulse">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                🦊
              </div>
              <div className="bg-gray-800 rounded-lg px-4 py-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-6">
          <div className="bg-gray-800 rounded-lg flex items-center px-4 py-3 shadow-xl">
            <Plus size={20} className="text-gray-400 cursor-pointer hover:text-purple-400 transition-colors" />
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder={`Message #${activeChannel}`}
              className="flex-1 bg-transparent px-4 outline-none text-gray-100 placeholder-gray-500"
            />
            <button
              onClick={handleSend}
              className="bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-lg hover:from-purple-500 hover:to-pink-500 transition-all hover:scale-105 shadow-lg"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Call Animation Overlay */}
      {callAnimation && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 animate-fadeIn">
          <div className="text-center">
            <div className="w-32 h-32 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse shadow-2xl shadow-green-500/50">
              <Phone size={48} className="text-white animate-bounce" />
            </div>
            <div className="text-2xl font-bold mb-2">Calling...</div>
            <div className="text-gray-400">Connecting to voice channel</div>
          </div>
        </div>
      )}

      {/* Active Call Bar */}
      {inCall && (
        <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-gray-900 to-gray-800 border-t border-green-500/30 p-4 flex items-center justify-between shadow-2xl animate-slideUp z-40">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center animate-pulse shadow-lg shadow-green-500/50">
              <Volume2 size={24} className="text-white" />
            </div>
            <div>
              <div className="font-semibold text-green-400">Voice Connected</div>
              <div className="text-sm text-gray-400">#general • 3 members</div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setMuted(!muted)}
              className={`p-3 rounded-full transition-all hover:scale-110 ${
                muted ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-700 hover:bg-gray-600'
              }`}
            >
              {muted ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <button
              onClick={endCall}
              className="p-3 bg-red-600 rounded-full hover:bg-red-500 transition-all hover:scale-110 shadow-lg shadow-red-500/50"
            >
              <PhoneOff size={20} />
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}