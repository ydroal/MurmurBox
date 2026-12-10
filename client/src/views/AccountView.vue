<script setup>
import axiosInstance from '@/axios';
import { ref, onMounted, watch } from 'vue';
import { useUserStore } from '@/stores/user';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import PrimaryButton from '@/components/PrimaryButton.vue';
import { resizeImage } from '@/utils/resizeImage';
import UserAvatar from '@/components/UserAvatar.vue';

const userStore = useUserStore();
const fileInput = ref(null);
let userInfo = ref({ username: '', email: '', profileImageUrl: '' });
let initialUserInfo = ref({ username: '', email: '', profileImageUrl: '' });
let editMode = ref(false); // 編集モードを管理するためのref
let selectedFile = ref(null); // 選択された画像ファイルを保持するための変数
let previewImageUrl = ref(null);

onMounted(async () => {
  if (userStore.user) {
    userInfo.value = { ...userStore.user };
    initialUserInfo.value = { ...userStore.user };
  }
});

// 選択された画像のプレビューを表示
const clearPreview = () => {
  if (previewImageUrl.value) URL.revokeObjectURL(previewImageUrl.value);
  previewImageUrl.value = null;
};

const onFileChange = event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return; // 選択がキャンセルされたときは何もしない
  if (!file.type.startsWith('image/')) {
    alert('Please select an image file.');
    event.target.value = '';
    return;
  }
  clearPreview();
  selectedFile.value = file;
  previewImageUrl.value = URL.createObjectURL(file); //オブジェクトURLを作成
};

const cancelEdit = () => {
  editMode.value = false;
  userInfo.value = { ...initialUserInfo.value }; // 初期状態に戻す
  selectedFile.value = null;
  clearPreview();
};

const edit = () => {
  editMode.value = true;
};

const update = async () => {
  const updates = {};
  if (userInfo.value.username !== initialUserInfo.value.username) {
    updates.username = userInfo.value.username;
  }
  if (selectedFile.value) {
    const storage = getStorage();
    // 同じパスに上書きする(変更のたびにファイルが増えないように)
    const fileRef = storageRef(storage, `profile_images/${userStore.user.uid}/avatar.jpg`);
    try {
      // アップロード前に縮小する(長辺 512px の JPEG)
      const resized = await resizeImage(selectedFile.value);
      await uploadBytes(fileRef, resized, { contentType: 'image/jpeg' });
      // URL が同じだとブラウザのキャッシュで古い画像が出るので、更新のたびに変わる印を付ける
      const newProfileUrl = `${await getDownloadURL(fileRef)}&v=${Date.now()}`;
      updates.profileImageUrl = newProfileUrl;
      userInfo.value.profileImageUrl = newProfileUrl;
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Failed to upload image. Please try again.');
      return; // 画像のアップロードに失敗した場合はここで処理を中断
    }
  }

  if (Object.keys(updates).length > 0) {
    try {
      const res = await axiosInstance.put('/user/update', updates);
      if (res.status === 200) {
        userStore.user = res.data.user;
        initialUserInfo.value = { ...userInfo.value };
        editMode.value = false; // 編集モードを解除
      } else {
        console.error('Failed to update user data');
      }
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Error updating profile. Please check your connection and try again.');
    }
  }
  editMode.value = false;
};

// editModeの値が変わったときにファイル選択を有効/無効にする
watch(editMode, newValue => {
  if (fileInput.value) {
    if (newValue) {
      fileInput.value.removeAttribute('disabled');
    } else {
      fileInput.value.setAttribute('disabled', 'disabled');
    }
  }
});
</script>

<template>
  <div class="pt-[88px] md:pt-36 px-0 md:px-4 lg:px-5 flex justify-center">
    <div
      class="bg-dark rounded-1 w-full max-w-[600px] h-auto md:h-[400px] pt-[72px] pb-6 md:pt-0 md:pb-0 rounded-3xl relative flex flex-col items-center justify-center mt-4"
    >
      <div class="bg-white rounded-full w-28 h-28 absolute -top-14 truncate">
        <input
          id="file-input"
          ref="fileInput"
          type="file"
          accept="image/*"
          @change="onFileChange"
          :disabled="!editMode"
          class="hidden"
        />
        <div v-if="editMode && selectedFile" class="w-full h-full">
          <UserAvatar :src="previewImageUrl || userInfo.profileImageUrl" alt="Preview" class="w-full h-full object-cover" />
        </div>

        <!-- <label for="file-input"> -->
        <label for="file-input" v-if="!selectedFile || !editMode" class="block w-full h-full">
          <UserAvatar :src="userInfo.profileImageUrl" alt="UserIcon" class="w-full h-full object-cover" />
        </label>
      </div>

      <h2 class="self-start mt-2 ml-6 mb-1 text-lg font-semibold font-en text-ivory">My account</h2>
      <hr class="w-full border-[0.5px] border-ivory50 lg:border-ivory border-solid" />
      <div class="text-ivory mt-6 md:mt-10 w-full px-5 md:px-0 md:w-2/3">
        <p class="text-ms font-semibold text-ivory ml-1">User name</p>
        <p class="text-sm font-light text-ivory ml-1">This will be displayed throughout this website</p>
        <input
          class="w-full h-12 md:h-10 rounded-xl bg-ivory mt-1 py-0 px-2.5 text-dark"
          type="text"
          :disabled="!editMode"
          v-if="userInfo"
          v-model="userInfo.username"
          data-testid="username-input"
        />
      </div>

      <div class="text-ivory mt-4 md:mt-3 mb-2 w-full px-5 md:px-0 md:w-2/3">
        <p class="text-ms font-semibold text-ivory ml-1">Email</p>
        <p class="text-sm font-light text-ivory ml-1">Note: Display only. Registered email cannot be changed</p>
        <input
          class="w-full h-12 md:h-10 rounded-xl bg-ivory/70 lg:bg-ivory mt-1 py-0 px-2.5 text-dark"
          type="text"
          disabled
          v-model="userInfo.email"
          data-testid="email-input"
        />
      </div>
      <!-- スマホは Cancel(左)と Update(右)を 2 等分。タブレット以上は従来どおり右寄せ(Update が左、Cancel が右) -->
      <div
        class="flex gap-3 md:gap-0 md:space-x-4 md:justify-end w-full px-5 md:px-0 md:w-2/3 mt-4 md:mt-3 mb-6 md:mb-0"
      >
        <PrimaryButton
          block
          class="flex-1 md:flex-none"
          @click="edit"
          v-if="!editMode"
          data-testid="edit-button"
          surface="dark"
        >
          Edit
        </PrimaryButton>
        <PrimaryButton
          block
          class="flex-1 md:flex-none md:order-2"
          @click="cancelEdit"
          v-if="editMode"
          data-testid="cancel-button"
          surface="dark"
        >
          Cancel
        </PrimaryButton>
        <PrimaryButton
          block
          class="flex-1 md:flex-none md:order-1"
          @click="update"
          v-if="editMode"
          data-testid="update-button"
          surface="dark"
        >
          Update
        </PrimaryButton>
      </div>
    </div>
  </div>
</template>
