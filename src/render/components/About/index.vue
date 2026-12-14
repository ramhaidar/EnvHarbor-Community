<template>
  <el-card>
    <template #header>
      <div class="flex items-baseline gap-3">
        <span class="text-2xl">EnvHarbor Community</span>
        <span>Version {{ version }}</span>
      </div>
    </template>
    <div class="about-panel">
      <div class="app-info">
        <div class="flex justify-center">
          <div class="app-icon" :class="{ 'app-icon--envharbor': community }" @click.stop="onIconClick"></div>
        </div>
        <p class="mt-5">
          EnvHarbor Community — based on FlyEnv; not endorsed by upstream.
        </p>
      </div>
      <el-row style="padding: 0 20px; margin-top: 30px">
        <el-col>
          {{ $t('feedback.about.thanks') }}
        </el-col>
        <el-col style="margin-top: 12px">
          {{ $t('feedback.about.starSponsor') }}
        </el-col>
      </el-row>
      <div style="margin: 20px 20px 0">
        <el-button type="primary" @click.stop="openIssues">{{
          $t('feedback.openGithubIssues')
        }}</el-button>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
  import { ref, onMounted, onUnmounted } from 'vue'
  import { app, shell } from '@/util/NodeFn'
  import IPC from '@/util/IPC'
  import { isCommunityEdition } from '@shared/build-edition'
  import { COMMUNITY_ISSUES_URL } from '@shared/community-branding'

  const community = isCommunityEdition()

  const version = ref('')

  const openIssues = () => {
    shell.openExternal(COMMUNITY_ISSUES_URL)
  }
  let times = 0
  let timer: any
  const onIconClick = () => {
    clearTimeout(timer)
    times += 1
    if (times === 5) {
      times = 0
      IPC.send('application:open-dev-window').then((key) => {
        IPC.off(key)
      })
    }
    timer = setTimeout(() => {
      times = 0
    }, 800)
  }

  onMounted(() => {
    app.getVersion().then((v: string) => {
      version.value = v
    })
  })

  onUnmounted(() => {
    console.log('about unmounted !!!')
  })
</script>
