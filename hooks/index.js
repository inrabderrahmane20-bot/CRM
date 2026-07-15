'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

// ─── Contacts ──────────────────────────────────────────────────────────────

export function useContacts() {
  return useQuery({
    queryKey: ['contacts'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/crm/contacts');
        const list = (d.contacts || []).filter(Boolean);
        return list.length ? list : null;
      } catch {
        return null;
      }
    },
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.post('/api/crm/contacts', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}

export function useUpdateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.patch(`/api/crm/contacts/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}

export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.del(`/api/crm/contacts/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}

// ─── Deals ─────────────────────────────────────────────────────────────────

export function useDeals() {
  return useQuery({
    queryKey: ['deals'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/crm/deals');
        const list = (d.deals || []).filter(Boolean);
        return list.length ? list : null;
      } catch {
        return null;
      }
    },
  });
}

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.post('/api/crm/deals', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

export function useUpdateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.patch(`/api/crm/deals/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

export function useDeleteDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.del(`/api/crm/deals/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

// ─── Stages ────────────────────────────────────────────────────────────────

export function useStages() {
  return useQuery({
    queryKey: ['stages'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/crm/stages');
        const seen = new Set();
        const deduped = (d.stages || []).filter(Boolean).filter(s => {
          if (seen.has(s.name)) return false;
          seen.add(s.name);
          return true;
        });
        return deduped.length ? deduped : null;
      } catch {
        return null;
      }
    },
  });
}

// ─── Analytics ─────────────────────────────────────────────────────────────

export function useAnalytics() {
  return useQuery({
    queryKey: ['analytics'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/crm/analytics');
        return d && Object.keys(d).length ? d : null;
      } catch {
        return null;
      }
    },
  });
}

// ─── Activities ────────────────────────────────────────────────────────────

export function useActivities() {
  return useQuery({
    queryKey: ['activities'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/integrations/activities?limit=200');
        const list = (d.activities || []).filter(Boolean);
        return list.length ? list : null;
      } catch {
        return null;
      }
    },
  });
}

// ─── Fournisseurs ──────────────────────────────────────────────────────────

export function useFournisseurs() {
  return useQuery({
    queryKey: ['fournisseurs'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/crm/fournisseurs');
        const l = (d.fournisseurs || []);
        return l.length ? l : null;
      } catch {
        return null;
      }
    },
  });
}

// ─── Admins ────────────────────────────────────────────────────────────────

export function useAdmins() {
  return useQuery({
    queryKey: ['admins'],
    queryFn: async () => {
      try {
        const d = await api.get('/api/crm/admins');
        return d.admins || [];
      } catch {
        return [];
      }
    },
  });
}

export function useCreateAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.post('/api/crm/admins', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admins'] }),
  });
}

export function useUpdateAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.patch(`/api/crm/admins/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admins'] }),
  });
}

export function useDeleteAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.del(`/api/crm/admins/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admins'] }),
  });
}

// ─── Admin Activity ────────────────────────────────────────────────────────

export function useAdminActivity(adminId = '') {
  return useQuery({
    queryKey: ['adminActivity', adminId],
    queryFn: async () => {
      try {
        const url = `/api/crm/admin-activity?limit=200${adminId ? `&admin_id=${adminId}` : ''}`;
        const d = await api.get(url);
        return d.activities || [];
      } catch {
        return [];
      }
    },
    refetchInterval: 30_000,
  });
}

// ─── Sync Bookings ─────────────────────────────────────────────────────────

export function useSyncBookings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/api/crm/sync', {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}
