import AsyncStorage from "@react-native-async-storage/async-storage";

const K_USER_ID = "habitoo.user_id";
const K_NICKNAME = "habitoo.nickname";

export async function saveUser(id: string, nickname: string) {
  await AsyncStorage.multiSet([[K_USER_ID, id], [K_NICKNAME, nickname]]);
}

export async function getUserId(): Promise<string | null> {
  return AsyncStorage.getItem(K_USER_ID);
}

export async function getNickname(): Promise<string | null> {
  return AsyncStorage.getItem(K_NICKNAME);
}

export async function clearUser() {
  await AsyncStorage.multiRemove([K_USER_ID, K_NICKNAME]);
}
