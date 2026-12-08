// Copyright (c) Microsoft Corporation.
// SPDX-License-Identifier: MIT

import { parseArgs } from 'node:util'
import semanticRelease, { getLogger, resolveConfig, resolveEnvCi } from '@semantic-release/core'

export async function runRelease(
  runtimeOptions = {},
  { cwd = process.cwd(), env = process.env, stdout = process.stdout, stderr = process.stderr } = {},
) {
  const context = {
    cwd,
    env,
    stdout,
    stderr,
    envCi: resolveEnvCi({ cwd, env }),
    logger: getLogger({ stdout, stderr }),
  }
  const { options, plugins } = await resolveConfig(
    context,
    { extends: './.releaserc.cjs', ...runtimeOptions },
    { buildPlugins: true },
  )

  if (context.envCi.isCi && context.envCi.isPr && !options.noCi) {
    context.logger.log('Skipping release from a pull request.')
    return false
  }

  if (!context.envCi.isCi && !options.dryRun && !options.noCi) {
    options.dryRun = true
    context.logger.warn('Not running in CI; using dry-run mode.')
  }

  return semanticRelease({ context: { ...context, options }, plugins })
}

if (import.meta.main) {
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 26 || (major === 26 && minor < 13)) {
    throw new Error('Release tooling requires Node.js 26.13 or newer.')
  }

  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean' },
      'no-ci': { type: 'boolean' },
    },
  })

  const options = {}
  if (values['dry-run']) options.dryRun = true
  if (values['no-ci']) options.noCi = true
  await runRelease(options)
}
