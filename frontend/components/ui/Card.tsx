import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ children, className = '', noPadding = false, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`
        bg-slate-900/50 backdrop-blur-xl 
        border border-slate-800/60 
        rounded-xl overflow-hidden
        shadow-xl shadow-black/20
        transition-all duration-200
        ${onClick ? 'cursor-pointer hover:border-slate-700 hover:shadow-2xl' : ''}
        ${className}
      `}
    >
      <div className={noPadding ? '' : 'p-6'}>
        {children}
      </div>
    </div>
  );
};

export default Card;