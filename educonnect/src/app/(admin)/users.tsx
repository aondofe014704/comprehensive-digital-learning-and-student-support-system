import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { Avatar, Badge, EmptyState, LoadingSpinner, SearchBar } from '@/components/ui';
import { getAllUsers, updateUserRole } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Profile } from '@/lib/database.types';

const PRIMARY = '#4F46E5';

function roleBadgeVariant(role: string) {
  if (role === 'admin') return 'danger' as const;
  if (role === 'teacher') return 'warning' as const;
  return 'default' as const;
}

export default function UsersScreen() {
  const theme = useTheme();
  const [users, setUsers] = useState<Profile[]>([]);
  const [filtered, setFiltered] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Profile | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await getAllUsers();
      setUsers(data);
      setFiltered(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  useEffect(() => {
    const q = search.toLowerCase();
    if (!q) {
      setFiltered(users);
    } else {
      setFiltered(
        users.filter(
          (u) =>
            u.full_name?.toLowerCase().includes(q) ||
            u.email?.toLowerCase().includes(q),
        ),
      );
    }
  }, [search, users]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchUsers();
  }, [fetchUsers]);

  const openModal = (user: Profile) => {
    setSelected(user);
    setModalVisible(true);
  };

  const closeModal = () => {
    setSelected(null);
    setModalVisible(false);
  };

  const handleRoleChange = async (role: 'student' | 'teacher' | 'admin') => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await updateUserRole(selected.user_id, role);
      closeModal();
      fetchUsers();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to update role');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = () => {
    if (!selected) return;
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete ${selected.full_name ?? selected.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const { error } = await supabase
                .from('profiles')
                .delete()
                .eq('user_id', selected.user_id);
              if (error) throw error;
              closeModal();
              fetchUsers();
            } catch (err: any) {
              Alert.alert('Error', err.message ?? 'Failed to delete account');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  if (loading) return <LoadingSpinner message="Loading users..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: theme.text }]}>Users</Text>
      </View>
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search by name or email..."
      />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState
            title="No users found"
            description="Try a different search term."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={[styles.row, { backgroundColor: theme.backgroundElement }]}
            onPress={() => openModal(item)}
          >
            <Avatar
              uri={item.avatar_url ?? undefined}
              name={item.full_name ?? item.email ?? '?'}
              size="md"
            />
            <View style={styles.rowInfo}>
              <Text style={[styles.rowName, { color: theme.text }]}>
                {item.full_name ?? '—'}
              </Text>
              <Text style={[styles.rowEmail, { color: theme.textSecondary }]}>
                {item.email ?? '—'}
              </Text>
              <Text style={[styles.rowDate, { color: theme.textSecondary }]}>
                Joined {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
            <Badge label={item.role} variant={roleBadgeVariant(item.role)} />
          </Pressable>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.background }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {selected?.full_name ?? selected?.email}
            </Text>
            {actionLoading ? (
              <LoadingSpinner size="small" />
            ) : (
              <>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: theme.backgroundElement }]}
                  onPress={() => handleRoleChange('student')}
                >
                  <Text style={[styles.actionText, { color: theme.text }]}>Change to Student</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: theme.backgroundElement }]}
                  onPress={() => handleRoleChange('teacher')}
                >
                  <Text style={[styles.actionText, { color: theme.text }]}>Change to Teacher</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: theme.backgroundElement }]}
                  onPress={() => handleRoleChange('admin')}
                >
                  <Text style={[styles.actionText, { color: theme.text }]}>Change to Admin</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]}
                  onPress={handleDelete}
                >
                  <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete Account</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: theme.backgroundSelected }]}
                  onPress={closeModal}
                >
                  <Text style={[styles.actionText, { color: theme.textSecondary }]}>Cancel</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  heading: { fontSize: 22, fontWeight: '700' },
  list: { padding: 16, gap: 10 },
  emptyContainer: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600' },
  rowEmail: { fontSize: 13, marginTop: 2 },
  rowDate: { fontSize: 11, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  actionBtn: {
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  actionText: { fontSize: 15, fontWeight: '600' },
});
