import { useQuery } from '@tanstack/react-query';
import { adminList } from '../lib/adminApi.js';

// Admin reads use the ['admin', table, ...] key so writes can refresh them.
export const useAdminList = (table, opts = {}, deps = []) =>
  useQuery({ queryKey: ['admin', table, ...deps], queryFn: () => adminList(table, opts) });
