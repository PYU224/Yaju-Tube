// stores/instanceStore.ts
import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useSettingsStore } from '@/stores/settingsStore';

const FALLBACK_INSTANCE_URL = '810video.com';

export const useInstanceStore = defineStore('instanceStore', () => {
  const settingsStore = useSettingsStore();

  // 設定画面で保存したデフォルトインスタンス。未設定（空）なら既定値を使う
  const defaultInstanceUrl = computed(() => settingsStore.defaultInstanceUrl || FALLBACK_INSTANCE_URL);
  const instances = ref<{ name: string; url: string }[]>([]);
  const selectedInstanceUrl = ref<string>(defaultInstanceUrl.value);

  // デフォルトを変更したら、再起動を待たずに接続先も切り替える
  watch(defaultInstanceUrl, (url) => {
    selectedInstanceUrl.value = url;
  });

  // デフォルトが一覧に登録済みか。未登録なら一覧画面で別途表示し、
  // 他のインスタンスへ切り替えた後も必ず戻れるようにする
  const isDefaultInstanceSaved = computed(() =>
    instances.value.some(i => i.url === defaultInstanceUrl.value)
  );

  // ローカルストレージからインスタンスを読み込む
  const loadInstances = () => {
    const saved = localStorage.getItem('instances');
    if (saved) {
      instances.value = JSON.parse(saved);
    }
  };

  // インスタンスを追加する
  const addInstance = (instance: { name: string; url: string }) => {
    if (!instances.value.some(i => i.url === instance.url)) {
      instances.value.push(instance);
    }
  };

  // インスタンスを削除する
  const removeInstance = (url: string) => {
    instances.value = instances.value.filter(i => i.url !== url);
  };

  // インスタンスの変更をローカルストレージに保存
  watch(instances, (newVal) => {
    localStorage.setItem('instances', JSON.stringify(newVal));
  }, { deep: true });

  // 初期化時にインスタンスを読み込む
  loadInstances();

  return {
    instances,
    addInstance,
    removeInstance,
    defaultInstanceUrl,
    isDefaultInstanceSaved,
    selectedInstanceUrl,
  };
});
