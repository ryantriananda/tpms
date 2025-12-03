import React from 'react';
import { Role } from '../types';

interface RoleBadgeProps {
  role: Role;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role }) => {
  const styles = {
    [Role.ANALYST]: "bg-purple-100 text-purple-800 border-purple-200",
    [Role.DEVELOPER]: "bg-blue-100 text-blue-800 border-blue-200",
    [Role.QA]: "bg-emerald-100 text-emerald-800 border-emerald-200",
    [Role.USER]: "bg-orange-100 text-orange-800 border-orange-200",
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${styles[role]}`}>
      {role}
    </span>
  );
};
