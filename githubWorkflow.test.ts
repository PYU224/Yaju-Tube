// @vitest-environment node

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const workflow = readFileSync(
  new URL('./.github/workflows/ci.yml', import.meta.url),
  'utf8',
)

describe('GitHub Actions CI workflow', () => {
  it('runs the same web quality gates used for local release checks', () => {
    expect(workflow).toContain("node-version: '20.19'")
    expect(workflow).toContain('run: npm ci')
    expect(workflow).toContain('run: npm audit')
    expect(workflow).toContain('run: git diff --check')
    expect(workflow).toContain('run: npm run lint')
    expect(workflow).toContain('run: npm test')
    expect(workflow).toContain('run: npx vitest --run --coverage')
    expect(workflow).toContain('run: npm run build')
    expect(workflow).toContain('run: npm run test:e2e')
  })

  it('builds Android with pinned Java and SDK prerequisites', () => {
    expect(workflow).toContain("java-version: '17'")
    expect(workflow).toContain('uses: android-actions/setup-android@v3')
    expect(workflow).toContain("packages: 'platform-tools platforms;android-35 build-tools;35.0.0'")
    expect(workflow).toContain('run: npx cap sync android')
    expect(workflow).toContain('run: ./gradlew lintDebug')
    expect(workflow).toContain('run: ./gradlew testDebugUnitTest')
    expect(workflow).toContain('run: ./gradlew assembleDebug')
    expect(workflow).toContain('path: android/app/build/outputs/apk/debug/*.apk')
  })
})

describe('GitHub Actions release workflow', () => {
  const release = readFileSync(
    new URL('./.github/workflows/release.yml', import.meta.url),
    'utf8',
  )
  const [buildJob, releaseJob] = release.split('\n  release:\n')

  it('runs for version tags and can be started for an existing tag', () => {
    expect(release).toContain("tags: ['v*']")
    expect(release).toContain('workflow_dispatch:')
    expect(buildJob).toContain('./gradlew assembleRelease')
  })

  it('keeps the signing key out of the job that runs third-party build code', () => {
    expect(buildJob).not.toContain('secrets.')
    expect(buildJob).not.toContain('contents: write')
    expect(releaseJob).toContain('secrets.ANDROID_KEYSTORE_BASE64')
    expect(releaseJob).not.toMatch(/npm |gradlew /)
  })

  it('names the APK the way zapstore.yaml looks it up and leaves publishing to a person', () => {
    const zapstore = readFileSync(new URL('./zapstore.yaml', import.meta.url), 'utf8')
    const pattern = /^match: '(.+)'$/m.exec(zapstore)?.[1] ?? ''

    expect(releaseJob).toContain('"Yaju-Tube-$TAG.apk"')
    expect('Yaju-Tube-v1.9.apk').toMatch(new RegExp(pattern))
    expect(releaseJob).toContain('--draft')
  })
})
