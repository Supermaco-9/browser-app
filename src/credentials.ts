import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'saved_credentials';

export type Credential = {
  id: string;
  url: string;
  username: string;
  password: string;
  createdAt: number;
};

export async function loadCredentials(): Promise<Credential[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveCredential(c: Omit<Credential, 'id' | 'createdAt'>): Promise<Credential> {
  const list = await loadCredentials();
  const cred: Credential = { ...c, id: `cred-${Date.now()}`, createdAt: Date.now() };
  list.push(cred);
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return cred;
}

export async function deleteCredential(id: string): Promise<void> {
  const list = await loadCredentials();
  await AsyncStorage.setItem(KEY, JSON.stringify(list.filter((c) => c.id !== id)));
}
