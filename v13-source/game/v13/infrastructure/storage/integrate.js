/* Connect the backup module to the existing synchronous persistence path. */
(function () {
  'use strict';
  try {
    const manager = AstralysBackupV13.create(localStorage, 'v13phase1_astralys_alpha5_v1', value => !!validSaveB1(value));
    persist = manager.wrap(persist);
    Object.defineProperty(globalThis, 'astralysV13Backup', {value: manager, configurable: true});
  } catch (error) {
    console.warn('Astralys V13: backup rotation unavailable', error);
  }
})();
