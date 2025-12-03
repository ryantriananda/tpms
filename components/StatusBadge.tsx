import React from 'react';
import { TaskStatus } from '../types';

interface StatusBadgeProps {
  status: TaskStatus;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const formatStatus = (s: string) => s.replace(/_/g, ' ');
  
  const getColor = (s: TaskStatus) => {
    switch (s) {
      case TaskStatus.DRAFT: return "bg-gray-100 text-gray-600";
      case TaskStatus.ANALYSIS: return "bg-purple-100 text-purple-600";
      case TaskStatus.DOD_FINALIZATION: return "bg-pink-100 text-pink-600";
      case TaskStatus.READY_FOR_DEV: return "bg-blue-100 text-blue-600";
      case TaskStatus.IN_DEVELOPMENT: return "bg-blue-500 text-white";
      case TaskStatus.READY_FOR_QA: return "bg-yellow-100 text-yellow-700";
      case TaskStatus.QA_TESTING: return "bg-amber-500 text-white";
      case TaskStatus.DONE: return "bg-green-500 text-white";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${getColor(status)}`}>
      {formatStatus(status)}
    </span>
  );
};
