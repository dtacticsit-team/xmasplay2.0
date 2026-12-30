import { GameLang, RoomId, ToastKey } from '../game/types';

export type Language = GameLang;
export type { ToastKey };

export interface RoomTranslation {
  name: string;
  shortName: string;
  missionTitle: string;
  missionBrief: string;
}

export interface TranslationBundle {
  meta: {
    pageTitle: string;
  };
  brand: {
    poweredBy: string;
    name: string;
    url: string;
    privacyPolicy: string;
    terms: string;
  };
  languageModal: {
    eyebrow: string;
    titleEn: string;
    titleTa: string;
    subtitleEn: string;
    subtitleTa: string;
    englishName: string;
    englishDesc: string;
    tamilName: string;
    tamilDesc: string;
  };
  desktopModal: {
    badge: string;
    title: string;
    body: string;
    desktopNote: string;
    mobileNote: string;
    startOnDesktop: string;
    continueAnyway: string;
    dismiss: string;
  };
  titleScreen: {
    badge: string;
    badgeWithProgress: (count: number) => string;
    title: string;
    subtitleBrand: string;
    description: string;
    beginShift: string;
    continueShift: string;
    controlsDesktop: string;
    controlsTouch: string;
  };
  hud: {
    shiftTasks: string;
    clickTaskHint: string;
    factoryOutput: string;
    giftsPerSec: string;
    follow: string;
    overview: string;
    toggleCameraTitle: string;
    toggleAudioTitle: string;
    settingsTitle: string;
    pauseTitle: string;
    restartTitle: string;
    fixStation: (shortName: string) => string;
    controlsMove: string;
    controlsRun: string;
    controlsMap: string;
    stationRestored: string;
    roomsOnline: (count: number) => string;
    restoredCount: (count: number, pct: number) => string;
    closePanel: string;
  };
  canvas: {
    fixPrompt: string;
    restored: string;
  };
  toasts: Record<ToastKey, string>;
  pause: {
    eyebrow: string;
    title: string;
    resume: string;
    muteAudio: string;
    unmuteAudio: string;
    restartFactory: string;
    languageLabel: string;
    settings: string;
  };
  settings: {
    eyebrow: string;
    title: string;
    languageLabel: string;
    languageHint: string;
    audioLabel: string;
    audioOn: string;
    audioOff: string;
    legalHeading: string;
    done: string;
  };
  rooms: Record<RoomId, RoomTranslation>;
  missions: {
    power: {
      doneHint: string;
      activeHint: string;
      reset: string;
      wiredCount: (n: number) => string;
    };
    boiler: {
      intake: string;
      intakeSub: string;
      release: string;
      releaseSub: string;
      damper: string;
      damperSub: string;
      safeZone: string;
      lowSteam: string;
      overpressure: string;
      safeRange: (min: number, max: number) => string;
      pressureLock: string;
      steady: string;
      furnaceOnline: string;
      holdSteady: string;
      doneMessage: string;
      equilibriumPrefix: string;
      tipLow: string;
      tipHigh: string;
      tipInRange: string;
      presetButton: string;
      footerHint: (target: number) => string;
      holding: string;
      tuning: string;
      rotateAria: (label: string) => string;
      decreaseAria: (label: string) => string;
      increaseAria: (label: string) => string;
    };
    assembly: {
      items: Record<'crate' | 'coal' | 'cane' | 'gear', string>;
      dropTop: string;
      dropBottom: string;
      beltRunning: string;
      toss: string;
      doneHint: string;
      activeHint: string;
      clearedCount: (n: number) => string;
      dragTitle: (label: string) => string;
    };
    wrapping: {
      gifts: [string, string, string];
      fbInitial: string;
      fbStamp: string;
      fbHit: string;
      fbDone: string;
      fbNext: string;
      fbMiss: string;
      target: string;
      bowPress: string;
      btnPull: string;
      btnSlam: string;
      keyHint: string;
      wrappedCount: (n: number) => string;
    };
    inspection: {
      scans: [string, string, string];
      scanLocked: string;
      inTolerance: string;
      matchPct: (n: number) => string;
      freqShort: string;
      freq: string;
      amp: string;
      phase: string;
      targetLabel: string;
      finishedHint: string;
      lockedHint: string;
      canLockHint: string;
      tuneHint: string;
      scansCount: (n: number) => string;
      btnLocked: string;
      btnLock: string;
    };
    loading: {
      switches: {
        brakes: { label: string; sub: string };
        chute: { label: string; sub: string };
        harness: { label: string; sub: string };
      };
      needSubsystems: string;
      readyCount: (n: number) => string;
      lift: string;
      liftAria: (label: string) => string;
      leverTitle: string;
      leverLaunched: string;
      leverCanLaunch: string;
      leverWaitingRooms: string;
      leverFlipSwitches: string;
      pulledPct: (n: number) => string;
      launching: string;
      launch: string;
      pullAria: string;
    };
  };
  finale: {
    cinematicLoading: string;
    cinematicMerry: string;
    cinematicStats: (mins: number, secs: number) => string;
    openCard: string;
    cardEyebrow: string;
    defaultHeading: string;
    defaultMessage: string;
    defaultClosing: string;
    defaultTo: string;
    defaultFrom: string;
    cardToPrefix: string;
    panelEyebrow: string;
    panelTitle: string;
    toLabel: string;
    toPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    fromLabel: string;
    fromPlaceholder: string;
    startAgain: string;
    share: string;
    sharing: string;
    sharedSuccess: string;
    shareError: string;
    shareTitle: string;
    buildShareText: (to: string, message: string, from: string) => string;
    fallback: {
      title: string;
      description: string;
      saveImage: string;
      imageSaved: string;
      copyMessage: string;
      messageCopied: string;
      copyFailed: string;
      nativeTextShare: string;
      close: string;
    };
  };
  legal: {
    privacyTab: string;
    termsTab: string;
    close: string;
    lastUpdated: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    meta: {
      pageTitle: 'Shift at the North Pole',
    },
    brand: {
      poweredBy: 'Powered by',
      name: "D'Tactics IT",
      url: 'https://dtacticsit.com/',
      privacyPolicy: 'Privacy Policy',
      terms: 'Terms & Conditions',
    },
    languageModal: {
      eyebrow: 'Shift at the North Pole',
      titleEn: 'Choose Your Language',
      titleTa: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
      subtitleEn: 'Select your preferred language. You can switch anytime in Settings.',
      subtitleTa: 'விருப்பமான மொழியைத் தேர்ந்தெடுக்கவும். அமைப்புகளில் எப்போதும் மாற்றலாம்.',
      englishName: 'English',
      englishDesc: 'Play in English',
      tamilName: 'தமிழ்',
      tamilDesc: 'தமிழில் விளையாடுங்கள்',
    },
    desktopModal: {
      badge: 'Display Tip',
      title: 'Enjoy the Best Experience on Desktop',
      body: 'For the best gameplay, immersive visuals, and smoother controls, we recommend playing on a desktop or laptop.',
      desktopNote: 'You are on a desktop or laptop — ready for the crispest workshop visuals and keyboard & mouse precision.',
      mobileNote: 'This game is optimized for desktop, yet remains fully playable right here with tap-to-move and the virtual joystick.',
      startOnDesktop: 'Start on Desktop for the widest view & smoothest workshop controls.',
      continueAnyway: 'Continue Anyway',
      dismiss: 'Dismiss',
    },
    titleScreen: {
      badge: 'Christmas Eve Emergency • Output 0%',
      badgeWithProgress: (count) => `Shift in Progress • ${count}/6 Rooms Restored`,
      title: 'Shift at the North Pole',
      subtitleBrand: '',
      description: 'Explore six workshop bays, repair every broken machine, and launch Santa’s sleigh before midnight.',
      beginShift: 'Begin Shift',
      continueShift: 'Continue Shift',
      controlsDesktop: 'WASD / Arrows / Click to Move  •  E / Space to Repair  •  M Map',
      controlsTouch: 'Tap anywhere or use the joystick to move  •  Tap machines to repair',
    },
    hud: {
      shiftTasks: 'Shift Tasks',
      clickTaskHint: 'Tap any task to walk there',
      factoryOutput: 'Factory Output',
      giftsPerSec: 'Gifts / Sec',
      follow: 'Follow',
      overview: 'Overview',
      toggleCameraTitle: 'Toggle Overview / Follow Camera (M)',
      toggleAudioTitle: 'Toggle Audio',
      settingsTitle: 'Settings',
      pauseTitle: 'Pause (Esc)',
      restartTitle: 'Restart Shift',
      fixStation: (shortName) => `FIX ${shortName.toUpperCase()}`,
      controlsMove: 'WASD / Click',
      controlsRun: 'Shift Run',
      controlsMap: 'M Map',
      stationRestored: 'Station Restored',
      roomsOnline: (count) => `${count} of 6 workshop rooms back online`,
      restoredCount: (count, pct) => `${count} of 6 workshop rooms restored • ${pct}% output`,
      closePanel: 'Close panel',
    },
    canvas: {
      fixPrompt: '[E]  FIX',
      restored: 'RESTORED',
    },
    toasts: {
      start: 'Power Room is down! Head to the glowing switchboard.',
      resume: 'Welcome back! Continue restoring the remaining stations.',
      reset: 'Factory reset. Restore all six stations!',
      power: 'Electricity restored! Workshop lights are blazing to life.',
      boiler: 'Furnace roaring warmly! Heavy steam is clearing.',
      assembly: 'Conveyor jam cleared! Toys are moving down the line.',
      wrapping: 'Ribbon press online! Freshly wrapped gifts are rolling out.',
      inspection: 'Optical scanners calibrated! Gifts cleared for departure.',
      loading: 'All systems GO for sleigh takeoff!',
    },
    pause: {
      eyebrow: 'Shift Paused',
      title: 'Take a Breather',
      resume: 'Resume Shift',
      muteAudio: 'Mute Audio',
      unmuteAudio: 'Unmute Audio',
      restartFactory: 'Restart Factory',
      languageLabel: 'Language',
      settings: 'Settings',
    },
    settings: {
      eyebrow: 'Workshop Console',
      title: 'Settings',
      languageLabel: 'Language',
      languageHint: 'Updates menus, missions, HUD, greeting card, and legal pages immediately.',
      audioLabel: 'Sound & Ambience',
      audioOn: 'Enabled',
      audioOff: 'Muted',
      legalHeading: 'Information & Legal',
      done: 'Done',
    },
    rooms: {
      power: {
        name: 'Power Room',
        shortName: 'Power',
        missionTitle: 'Restore Main Dynamo',
        missionBrief: 'Reconnect four high-voltage braided wires to restore factory electricity.',
      },
      boiler: {
        name: 'Boiler Room',
        shortName: 'Boiler',
        missionTitle: 'Stabilize Steam Furnace',
        missionBrief: 'Tune the brass intake, release, and damper valves to hold safe pressure.',
      },
      assembly: {
        name: 'Assembly Room',
        shortName: 'Assembly',
        missionTitle: 'Clear Conveyor Jam',
        missionBrief: 'Drag four heavy obstructions off the slatted belt to restart toy assembly.',
      },
      wrapping: {
        name: 'Wrapping Room',
        shortName: 'Wrapping',
        missionTitle: 'Run Stamping Press',
        missionBrief: 'Wrap three gifts and slam the brass bow press on the golden mark.',
      },
      inspection: {
        name: 'Inspection Room',
        shortName: 'Inspection',
        missionTitle: 'Calibrate Optical Scanners',
        missionBrief: 'Match three oscilloscope frequencies to verify every wrapped gift.',
      },
      loading: {
        name: 'Loading Dock',
        shortName: 'Loading Dock',
        missionTitle: 'Launch Santa’s Sleigh',
        missionBrief: 'Enable all three safety interlocks and pull the crimson launch lever.',
      },
    },
    missions: {
      power: {
        doneHint: 'Main breaker locked! Restoring power...',
        activeHint: 'Drag or tap a left wire, then match the symbol & color on the right.',
        reset: 'Reset',
        wiredCount: (n) => `${n} / 4 WIRED`,
      },
      boiler: {
        intake: 'INTAKE',
        intakeSub: 'Raises pressure',
        release: 'RELEASE',
        releaseSub: 'Vents steam',
        damper: 'DAMPER',
        damperSub: 'Steadies needle',
        safeZone: '✓ SAFE ZONE',
        lowSteam: 'LOW STEAM',
        overpressure: 'OVERPRESSURE',
        safeRange: (min, max) => `SAFE ${min}–${max} PSI`,
        pressureLock: 'Pressure Lock',
        steady: 'STEADY',
        furnaceOnline: 'furnace online',
        holdSteady: 'hold steady',
        doneMessage: 'Stabilized! Warm steam is clearing from the workshop.',
        equilibriumPrefix: 'Equilibrium',
        tipLow: 'Raise INTAKE or lower RELEASE.',
        tipHigh: 'Lower INTAKE or raise RELEASE.',
        tipInRange: 'In range — raise DAMPER to stop needle wobble.',
        presetButton: 'Tune to recommended valves',
        footerHint: (target) => `Turn wheels, use − / +, or drag sliders. Target: ~${target} PSI.`,
        holding: 'HOLDING',
        tuning: 'TUNING',
        rotateAria: (label) => `Rotate ${label} valve wheel`,
        decreaseAria: (label) => `Decrease ${label}`,
        increaseAria: (label) => `Increase ${label}`,
      },
      assembly: {
        items: {
          crate: 'Splintered Crate',
          coal: 'Coal Sack',
          cane: 'Giant Candy Cane',
          gear: 'Wedged Brass Cog',
        },
        dropTop: '↑ Drop Off Belt Here ↑',
        dropBottom: '↓ Drop Off Belt Here ↓',
        beltRunning: '▶ CONVEYOR RUNNING SMOOTHLY ▶',
        toss: 'TOSS',
        doneHint: 'Belt cleared! Toys are rolling toward the Wrapping Room.',
        activeHint: 'Drag each object off the belt into the green discard bins (or use TOSS).',
        clearedCount: (n) => `${n} / 4 CLEARED`,
        dragTitle: (label) => `Drag ${label} off belt (or double-click to toss)`,
      },
      wrapping: {
        gifts: ['Blue Wooden Train', 'Plush Teddy Bear', 'Painted Nutcracker'],
        fbInitial: 'Pull the Paper Roll Lever to wrap the box!',
        fbStamp: 'Slam the Stamping Press when the ribbon carriage enters the golden zone!',
        fbHit: 'Crisp satin bow stamped!',
        fbDone: 'All 3 gifts wrapped and tied! Press running automatically.',
        fbNext: 'Next gift arrived! Pull the Paper Roll Lever.',
        fbMiss: 'Missed center! Aim between the golden target markers.',
        target: 'TARGET',
        bowPress: 'BOW PRESS',
        btnPull: '1. Pull Paper Roll',
        btnSlam: '2. Slam Bow Stamp',
        keyHint: 'works as the stamp control when the carriage is inside the target window.',
        wrappedCount: (n) => `${n} / 3 WRAPPED`,
      },
      inspection: {
        scans: ['TOY INTEGRITY', 'NAUGHTY / NICE SEAL', 'SLEIGH WEIGHT CHECK'],
        scanLocked: 'SCAN LOCKED ✓',
        inTolerance: 'IN TOLERANCE — LOCK SCAN',
        matchPct: (n) => `${n}% MATCH`,
        freqShort: 'FREQ',
        freq: 'FREQUENCY',
        amp: 'AMPLITUDE',
        phase: 'PHASE',
        targetLabel: 'TARGET',
        finishedHint: 'All scanners calibrated — every gift verified for departure!',
        lockedHint: 'Scan verified! Advancing to next frequency…',
        canLockHint: 'All three readings inside tolerance. Lock the scan!',
        tuneHint: 'Drag sliders or use − / + until every reading turns green at its target.',
        scansCount: (n) => `${n} / 3 SCANS`,
        btnLocked: 'LOCKED ✓',
        btnLock: 'LOCK SCAN',
      },
      loading: {
        switches: {
          brakes: { label: 'BRAKE RELEASE', sub: 'Runner clamps free' },
          chute: { label: 'CHUTE GATE OPEN', sub: 'Gift slide unlocked' },
          harness: { label: 'REINDEER HARNESS', sub: 'Flight bells armed' },
        },
        needSubsystems: 'Complete the other 5 workshop rooms first so gifts are fully loaded before launching!',
        readyCount: (n) => `${n} / 5 READY`,
        lift: 'LIFT',
        liftAria: (label) => `Lift safety cover for ${label}`,
        leverTitle: 'Final Sleigh Launch Lever',
        leverLaunched: 'Ignition! Clearing the runway across the aurora sky!',
        leverCanLaunch: 'All systems armed! Pull the crimson lever to 100% for departure.',
        leverWaitingRooms: 'Safety interlocks armed — waiting for all 5 factory rooms to come online.',
        leverFlipSwitches: 'Lift all three red covers and flip every safety switch upward first.',
        pulledPct: (n) => `${n}% PULLED`,
        launching: 'LAUNCHING...',
        launch: 'LAUNCH',
        pullAria: 'Pull Launch Lever',
      },
    },
    finale: {
      cinematicLoading: 'Loading Santa’s Sleigh…',
      cinematicMerry: 'Merry Christmas from the North Pole!',
      cinematicStats: (mins, secs) => `FACTORY OUTPUT: 100%  •  SHIFT TIME: ${mins}m ${secs}s`,
      openCard: 'Open Greeting Card →',
      cardEyebrow: 'SHIFT AT THE NORTH POLE',
      defaultHeading: 'Merry Christmas!',
      defaultMessage: 'May your Christmas be filled with joy, love, peace, and magical moments.',
      defaultClosing: 'With warm wishes',
      defaultTo: 'Dear Friend',
      defaultFrom: 'Head Elf Engineer',
      cardToPrefix: 'To',
      panelEyebrow: '100% Factory Restored',
      panelTitle: 'Personalize Your Greeting Card',
      toLabel: 'Recipient Name',
      toPlaceholder: 'Enter recipient name',
      messageLabel: 'Greeting Message',
      messagePlaceholder: 'Write your Christmas greeting...',
      fromLabel: 'Sender Name',
      fromPlaceholder: 'Enter your name',
      startAgain: 'Start Again',
      share: 'Share',
      sharing: 'Preparing…',
      sharedSuccess: 'Greeting card shared!',
      shareError: 'Could not open sharing right now.',
      shareTitle: 'Merry Christmas! — Shift at the North Pole',
      buildShareText: () => 'Merry Christmas! 🎄✨ Play my Christmas adventure: https://guessme.co/',
      fallback: {
        title: 'Share Your Christmas Card',
        description:
          'Direct image sharing is not supported in this browser. Save the greeting card image below and copy your message to share it anywhere.',
        saveImage: 'Save Card Image',
        imageSaved: 'Card Image Saved',
        copyMessage: 'Copy Greeting Message',
        messageCopied: 'Message Copied',
        copyFailed: 'Copy failed — please select the text manually.',
        nativeTextShare: 'Share Message Text',
        close: 'Close',
      },
    },
    legal: {
      privacyTab: 'Privacy Policy',
      termsTab: 'Terms & Conditions',
      close: 'Close',
      lastUpdated: 'Applies to the current browser version of Shift at the North Pole',
    },
  },

  ta: {
    meta: {
      pageTitle: 'வடதுருவப் பணி — Shift at the North Pole',
    },
    brand: {
      poweredBy: 'Powered by',
      name: "D'Tactics IT",
      url: 'https://dtacticsit.com/',
      privacyPolicy: 'தனியுரிமைக் கொள்கை',
      terms: 'விதிமுறைகள் & நிபந்தனைகள்',
    },
    languageModal: {
      eyebrow: 'Shift at the North Pole',
      titleEn: 'Choose Your Language',
      titleTa: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
      subtitleEn: 'Select your preferred language. You can switch anytime in Settings.',
      subtitleTa: 'விருப்பமான மொழியைத் தேர்ந்தெடுக்கவும். அமைப்புகளில் எப்போதும் மாற்றலாம்.',
      englishName: 'English',
      englishDesc: 'Play in English',
      tamilName: 'தமிழ்',
      tamilDesc: 'தமிழில் விளையாடுங்கள்',
    },
    desktopModal: {
      badge: 'காட்சிப் பரிந்துரை',
      title: 'கணினியில் சிறந்த அனுபவத்தைப் பெறுங்கள்',
      body: 'சிறந்த விளையாட்டு அனுபவம், அழகான காட்சிகள் மற்றும் எளிதான கட்டுப்பாடுகளுக்கு கணினி அல்லது மடிக்கணினியில் விளையாட பரிந்துரைக்கிறோம்.',
      desktopNote: 'நீங்கள் ஏற்கனவே கணினி அல்லது மடிக்கணினியில் உள்ளீர்கள் — மிகத் தெளிவான காட்சியும் எளிதான விசைப்பலகை மற்றும் மவுஸ் கட்டுப்பாடும் தயாராக உள்ளன.',
      mobileNote: 'இந்த விளையாட்டு கணினிக்காக மேம்படுத்தப்பட்டுள்ளது; இருப்பினும் தொடுதிரை மற்றும் ஜாய்ஸ்டிக் கட்டுப்பாடுகளுடன் இங்கேயே முழுமையாக விளையாடலாம்.',
      startOnDesktop: 'கணினியில் தொடங்குங்கள் — அகலமான காட்சிக்கும் மென்மையான கட்டுப்பாட்டிற்கும் சிறந்த தேர்வு.',
      continueAnyway: 'இப்படியே தொடரவும்',
      dismiss: 'மூடு',
    },
    titleScreen: {
      badge: 'கிறிஸ்துமஸ் ஈவ் அவசரம் • உற்பத்தி 0%',
      badgeWithProgress: (count) => `பணி நடைபெறுகிறது • ${count}/6 அறைகள் தயார்`,
      title: 'வடதுருவப் பணி',
      subtitleBrand: 'Shift at the North Pole',
      description: 'ஆறு தொழிற்சாலை அறைகளையும் சுற்றிப் பார்த்து, பழுதான இயந்திரங்களைச் சரிசெய்து, நள்ளிரவுக்குள் சாண்டாவின் வண்டியைப் புறப்படச் செய்யுங்கள்.',
      beginShift: 'பணியைத் தொடங்கு',
      continueShift: 'பணியைத் தொடரவும்',
      controlsDesktop: 'WASD / அம்புக்குறி / கிளிக்: நகர  •  E / Space: சரிசெய்ய  •  M: வரைபடம்',
      controlsTouch: 'நகர திரையைத் தொடவும் அல்லது ஜாய்ஸ்டிக்கைப் பயன்படுத்தவும்  •  சரிசெய்ய இயந்திரத்தைத் தொடவும்',
    },
    hud: {
      shiftTasks: 'பணிப் பட்டியல்',
      clickTaskHint: 'அங்கு செல்ல பணியைத் தொடவும்',
      factoryOutput: 'உற்பத்தி அளவு',
      giftsPerSec: 'பரிசு / விநாடி',
      follow: 'பின்தொடர்',
      overview: 'முழுக் காட்சி',
      toggleCameraTitle: 'முழுக் காட்சி / பின்தொடர் கேமரா (M)',
      toggleAudioTitle: 'ஒலி இயக்கு / நிறுத்து',
      settingsTitle: 'அமைப்புகள்',
      pauseTitle: 'இடைநிறுத்து (Esc)',
      restartTitle: 'மீண்டும் தொடங்கு',
      fixStation: (shortName) => `${shortName} சரிசெய்`,
      controlsMove: 'WASD / கிளிக்',
      controlsRun: 'Shift ஓட',
      controlsMap: 'M வரைபடம்',
      stationRestored: 'நிலையம் சரிசெய்யப்பட்டது',
      roomsOnline: (count) => `6 அறைகளில் ${count} மீண்டும் இயங்குகின்றன`,
      restoredCount: (count, pct) => `6 அறைகளில் ${count} சரிசெய்யப்பட்டன • ${pct}% உற்பத்தி`,
      closePanel: 'பலகையை மூடு',
    },
    canvas: {
      fixPrompt: '[E] சரிசெய்',
      restored: 'சரிசெய்யப்பட்டது',
    },
    toasts: {
      start: 'மின்சார அறை செயலிழந்துள்ளது! ஒளிரும் சுவிட்ச் பலகைக்குச் செல்லுங்கள்.',
      resume: 'மீண்டும் வருக! மீதமுள்ள நிலையங்களைத் தொடர்ந்து சரிசெய்யுங்கள்.',
      reset: 'தொழிற்சாலை மீட்டமைக்கப்பட்டது. ஆறு நிலையங்களையும் மீண்டும் சரிசெய்யுங்கள்!',
      power: 'மின்சாரம் திரும்பியது! தொழிற்சாலை விளக்குகள் பிரகாசமாக ஒளிர்கின்றன.',
      boiler: 'நீராவி உலை இதமாக இயங்குகிறது! அடர்ந்த புகை விலகி வருகிறது.',
      assembly: 'பட்டையின் தடை நீக்கப்பட்டது! பொம்மைகள் வரிசையாக நகர்கின்றன.',
      wrapping: 'ரிப்பன் இயந்திரம் இயங்கியது! அழகாகப் பொதி செய்த பரிசுகள் தயாராகின்றன.',
      inspection: 'ஆய்வு வருடிகள் சரியாக அமைக்கப்பட்டன! பரிசுகள் புறப்படத் தயார்.',
      loading: 'அனைத்து அமைப்புகளும் தயார்! சாண்டாவின் வண்டி புறப்படுகிறது!',
    },
    pause: {
      eyebrow: 'விளையாட்டு இடைநிறுத்தம்',
      title: 'சிறிய ஓய்வு',
      resume: 'தொடர்ந்து விளையாடு',
      muteAudio: 'ஒலியை நிறுத்து',
      unmuteAudio: 'ஒலியை இயக்கு',
      restartFactory: 'தொழிற்சாலையை மீட்டமை',
      languageLabel: 'மொழி',
      settings: 'அமைப்புகள்',
    },
    settings: {
      eyebrow: 'தொழிற்சாலைக் கட்டுப்பாடு',
      title: 'அமைப்புகள்',
      languageLabel: 'மொழித் தேர்வு',
      languageHint: 'மெனு, பணிகள், திரைக் குறிப்புகள், வாழ்த்து அட்டை மற்றும் சட்டப் பக்கங்கள் உடனடியாக மாறும்.',
      audioLabel: 'ஒலி மற்றும் பின்னணி இசை',
      audioOn: 'இயக்கத்தில்',
      audioOff: 'நிறுத்தப்பட்டது',
      legalHeading: 'தகவல் மற்றும் விதிமுறைகள்',
      done: 'முடிந்தது',
    },
    rooms: {
      power: {
        name: 'மின்சார அறை',
        shortName: 'மின்சாரம்',
        missionTitle: 'முதன்மை மின்னாக்கியைச் சரிசெய்',
        missionBrief: 'தொழிற்சாலைக்கு மின்சாரம் திரும்ப, நான்கு வண்ண மின் கம்பிகளையும் சரியாக இணைக்கவும்.',
      },
      boiler: {
        name: 'கொதிகலன் அறை',
        shortName: 'கொதிகலன்',
        missionTitle: 'நீராவி உலையை நிலைப்படுத்து',
        missionBrief: 'அழுத்தத்தைப் பாதுகாப்பான அளவில் நிலைநிறுத்த மூன்று பித்தளை வால்வுகளையும் சரிசெய்யவும்.',
      },
      assembly: {
        name: 'இணைப்பு அறை',
        shortName: 'இணைப்பு',
        missionTitle: 'பட்டையின் தடையை நீக்கு',
        missionBrief: 'பொம்மை தயாரிப்பை மீண்டும் தொடங்க பட்டையில் சிக்கியுள்ள நான்கு பொருட்களையும் அகற்றவும்.',
      },
      wrapping: {
        name: 'பேக்கிங் அறை',
        shortName: 'பேக்கிங்',
        missionTitle: 'ரிப்பன் முத்திரை இயந்திரத்தை இயக்கு',
        missionBrief: 'மூன்று பரிசுகளைப் பொதி செய்து, பொன்னிறக் குறியீட்டில் ரிப்பன் முத்திரையைப் பதிக்கவும்.',
      },
      inspection: {
        name: 'ஆய்வு அறை',
        shortName: 'ஆய்வு',
        missionTitle: 'ஒளி வருடிகளை அளவீடு செய்',
        missionBrief: 'ஒவ்வொரு பரிசையும் சரிபார்க்க மூன்று அலைவரிசைகளையும் துல்லியமாகப் பொருத்தவும்.',
      },
      loading: {
        name: 'ஏற்றுமதித் தளம்',
        shortName: 'ஏற்றுமதி',
        missionTitle: 'சாண்டாவின் வண்டியைப் புறப்படச் செய்',
        missionBrief: 'மூன்று பாதுகாப்பு சுவிட்சுகளையும் இயக்கி, இறுதி சிவப்பு நெம்புகோலை இழுக்கவும்.',
      },
    },
    missions: {
      power: {
        doneHint: 'முதன்மை சுவிட்ச் இணைக்கப்பட்டது! மின்சாரம் திரும்புகிறது…',
        activeHint: 'இடது கம்பியை இழுத்து அல்லது தொட்டு, வலதுபுறம் உள்ள அதே நிறம் மற்றும் குறியீட்டுடன் இணைக்கவும்.',
        reset: 'மீட்டமை',
        wiredCount: (n) => `${n} / 4 இணைப்பு`,
      },
      boiler: {
        intake: 'உள்வரும் வால்வு',
        intakeSub: 'அழுத்தத்தைக் கூட்டும்',
        release: 'வெளியேற்று வால்வு',
        releaseSub: 'நீராவியைக் குறைக்கும்',
        damper: 'நிலைப்படுத்தி',
        damperSub: 'முள் ஆட்டத்தைக் குறைக்கும்',
        safeZone: '✓ பாதுகாப்பான அளவு',
        lowSteam: 'குறைந்த அழுத்தம்',
        overpressure: 'அதிக அழுத்தம்',
        safeRange: (min, max) => `பாதுகாப்பு ${min}–${max} PSI`,
        pressureLock: 'அழுத்த நிலைப்பாடு',
        steady: 'நிலையானது',
        furnaceOnline: 'உலை தயார்',
        holdSteady: 'நிலையில் வைத்திருக்கவும்',
        doneMessage: 'நிலைப்படுத்தப்பட்டது! அடர்ந்த நீராவி தொழிற்சாலையிலிருந்து விலகுகிறது.',
        equilibriumPrefix: 'சமநிலை',
        tipLow: 'உள்வரும் வால்வைக் கூட்டவும் அல்லது வெளியேற்று வால்வைக் குறைக்கவும்.',
        tipHigh: 'உள்வரும் வால்வைக் குறைக்கவும் அல்லது வெளியேற்று வால்வைக் கூட்டவும்.',
        tipInRange: 'சரியான அளவில் உள்ளது — முள் ஆட்டத்தை நிறுத்த நிலைப்படுத்தியை உயர்த்தவும்.',
        presetButton: 'பரிந்துரைக்கப்பட்ட அளவில் அமை',
        footerHint: (target) => `சக்கரத்தைச் சுற்றவும், − / + அழுத்தவும் அல்லது நகர்த்தவும். இலக்கு: ~${target} PSI.`,
        holding: 'நிலையில் உள்ளது',
        tuning: 'சரிசெய்கிறது',
        rotateAria: (label) => `${label} சக்கரத்தைச் சுற்று`,
        decreaseAria: (label) => `${label} குறை`,
        increaseAria: (label) => `${label} கூட்டு`,
      },
      assembly: {
        items: {
          crate: 'உடைந்த மரப்பெட்டி',
          coal: 'நிலக்கரி மூட்டை',
          cane: 'பெரிய மிட்டாய் கோல்',
          gear: 'சிக்கிய பித்தளை சக்கரம்',
        },
        dropTop: '↑ இங்கே வெளியே போடவும் ↑',
        dropBottom: '↓ இங்கே வெளியே போடவும் ↓',
        beltRunning: '▶ பட்டை சீராக இயங்குகிறது ▶',
        toss: 'அகற்று',
        doneHint: 'பட்டை சுத்தமானது! பொம்மைகள் பேக்கிங் அறைக்கு நகர்கின்றன.',
        activeHint: 'ஒவ்வொரு பொருளையும் பச்சை நிறப் பகுதியில் இழுத்துப் போடவும் (அல்லது "அகற்று" பொத்தானைத் தொடவும்).',
        clearedCount: (n) => `${n} / 4 நீக்கப்பட்டது`,
        dragTitle: (label) => `${label} பட்டையிலிருந்து இழுக்கவும்`,
      },
      wrapping: {
        gifts: ['நீல மர ரயில்', 'மென்மையான டெடி கரடி', 'வண்ண நட்கிராக்கர்'],
        fbInitial: 'பெட்டியைப் பொதி செய்ய காகித உருளை நெம்புகோலை இழுக்கவும்!',
        fbStamp: 'குறியீடு பொன்னிறப் பகுதிக்குள் வரும்போது ரிப்பன் முத்திரையைப் பதிக்கவும்!',
        fbHit: 'அழகான சாட்டின் ரிப்பன் பதிக்கப்பட்டது!',
        fbDone: 'மூன்று பரிசுகளும் அழகாகப் பொதி செய்யப்பட்டன! இயந்திரம் தானாக இயங்குகிறது.',
        fbNext: 'அடுத்த பரிசு வந்துவிட்டது! காகித உருளையை இழுக்கவும்.',
        fbMiss: 'மையம் தவறியது! பொன்னிறக் கோடுகளுக்கு நடுவில் பதிக்கவும்.',
        target: 'இலக்கு',
        bowPress: 'ரிப்பன் அச்சு',
        btnPull: '1. காகித உருளையை இழு',
        btnSlam: '2. ரிப்பன் முத்திரை பதி',
        keyHint: 'பொன்னிறப் பகுதியில் வரும்போது முத்திரை பதிக்கவும் பயன்படுத்தலாம்.',
        wrappedCount: (n) => `${n} / 3 தயார்`,
      },
      inspection: {
        scans: ['பொம்மை தர ஆய்வு', 'நற்சான்று முத்திரை', 'வண்டி எடைச் சரிபார்ப்பு'],
        scanLocked: 'ஆய்வு முடிந்தது ✓',
        inTolerance: 'சரியான அளவு — பூட்டவும்',
        matchPct: (n) => `${n}% பொருத்தம்`,
        freqShort: 'அலைவெண்',
        freq: 'அலைவெண்',
        amp: 'அலைவீச்சு',
        phase: 'கட்டம்',
        targetLabel: 'இலக்கு',
        finishedHint: 'அனைத்து வருடிகளும் அளவீடு செய்யப்பட்டன — பரிசுகள் புறப்படத் தயார்!',
        lockedHint: 'ஆய்வு உறுதிசெய்யப்பட்டது! அடுத்த அலைவரிசைக்கு நகர்கிறது…',
        canLockHint: 'மூன்று அளவுகளும் சரியாகப் பொருந்தின. இப்போது பூட்டவும்!',
        tuneHint: 'மூன்று அளவுகளும் இலக்கு எண்ணில் பச்சையாக மாறும் வரை நகர்த்தவும் அல்லது − / + பயன்படுத்தவும்.',
        scansCount: (n) => `${n} / 3 ஆய்வு`,
        btnLocked: 'பூட்டப்பட்டது ✓',
        btnLock: 'ஆய்வைப் பூட்டு',
      },
      loading: {
        switches: {
          brakes: { label: 'பிரேக் விடுவிப்பு', sub: 'சக்கரப் பூட்டு திறக்கும்' },
          chute: { label: 'பரிசுக் கதவு திற', sub: 'சறுக்கு பாதை திறக்கும்' },
          harness: { label: 'மான் கடிவாளம்', sub: 'பறக்கும் மணிகள் தயார்' },
        },
        needSubsystems: 'புறப்படுவதற்கு முன் மீதமுள்ள 5 தொழிற்சாலை அறைகளையும் சரிசெய்யவும்!',
        readyCount: (n) => `${n} / 5 தயார்`,
        lift: 'திற',
        liftAria: (label) => `${label} பாதுகாப்பு மூடியைத் திற`,
        leverTitle: 'இறுதி புறப்பாடு நெம்புகோல்',
        leverLaunched: 'புறப்பட்டது! வண்ண ஒளி வானில் சாண்டாவின் வண்டி பறக்கிறது!',
        leverCanLaunch: 'அனைத்து அமைப்புகளும் தயார்! புறப்பட சிவப்பு நெம்புகோலை 100% வரை இழுக்கவும்.',
        leverWaitingRooms: 'பாதுகாப்பு சுவிட்சுகள் தயார் — மீதமுள்ள 5 அறைகள் இயங்கக் காத்திருக்கிறது.',
        leverFlipSwitches: 'முதலில் மூன்று சிவப்பு மூடிகளையும் திறந்து எல்லா சுவிட்சுகளையும் மேலே தள்ளவும்.',
        pulledPct: (n) => `${n}% இழுப்பு`,
        launching: 'புறப்படுகிறது…',
        launch: 'புறப்படு',
        pullAria: 'புறப்பாடு நெம்புகோலை இழுக்கவும்',
      },
    },
    finale: {
      cinematicLoading: 'சாண்டாவின் வண்டியில் பரிசுகள் ஏற்றப்படுகின்றன…',
      cinematicMerry: 'வடதுருவத்திலிருந்து இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்!',
      cinematicStats: (mins, secs) => `உற்பத்தி: 100%  •  நேரம்: ${mins} நிமி ${secs} விநா`,
      openCard: 'வாழ்த்து அட்டையைத் திற →',
      cardEyebrow: 'வடதுருவப் பணி',
      defaultHeading: 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்!',
      defaultMessage: 'உங்கள் கிறிஸ்துமஸ் மகிழ்ச்சி, அன்பு, அமைதி மற்றும் இனிய தருணங்களால் நிறைந்திருக்கட்டும்.',
      defaultClosing: 'அன்பான வாழ்த்துகளுடன்',
      defaultTo: 'அன்புள்ள நண்பருக்கு',
      defaultFrom: 'தலைமை எல்ஃப் பொறியாளர்',
      cardToPrefix: 'பெறுநர்',
      panelEyebrow: 'தொழிற்சாலை 100% தயார்',
      panelTitle: 'உங்கள் வாழ்த்து அட்டையை வடிவமைக்கவும்',
      toLabel: 'பெறுநர் பெயர்',
      toPlaceholder: 'பெறுநர் பெயரை உள்ளிடவும்',
      messageLabel: 'வாழ்த்து செய்தி',
      messagePlaceholder: 'உங்கள் கிறிஸ்துமஸ் வாழ்த்தை எழுதவும்...',
      fromLabel: 'அனுப்புநர் பெயர்',
      fromPlaceholder: 'உங்கள் பெயரை உள்ளிடவும்',
      startAgain: 'மீண்டும் தொடங்கு',
      share: 'பகிரவும்',
      sharing: 'தயாராகிறது…',
      sharedSuccess: 'வாழ்த்து அட்டை பகிரப்பட்டது!',
      shareError: 'இப்போது பகிர முடியவில்லை.',
      shareTitle: 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்! — Shift at the North Pole',
      buildShareText: () => 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்! 🎄✨ https://guessme.co/',
      fallback: {
        title: 'வாழ்த்து அட்டையைப் பகிரவும்',
        description:
          'இந்த உலாவியில் நேரடி படப் பகிர்வு ஆதரிக்கப்படவில்லை. கீழே உள்ள வாழ்த்து அட்டைப் படத்தைச் சேமித்து, செய்தியை நகலெடுத்து விரும்பிய செயலியில் பகிரலாம்.',
        saveImage: 'அட்டைப் படத்தைச் சேமி',
        imageSaved: 'படம் சேமிக்கப்பட்டது',
        copyMessage: 'வாழ்த்து செய்தியை நகலெடு',
        messageCopied: 'செய்தி நகலெடுக்கப்பட்டது',
        copyFailed: 'நகலெடுக்க முடியவில்லை — உரையை நேரடியாகத் தேர்ந்தெடுக்கவும்.',
        nativeTextShare: 'செய்தியைப் பகிர்',
        close: 'மூடு',
      },
    },
    legal: {
      privacyTab: 'தனியுரிமைக் கொள்கை',
      termsTab: 'விதிமுறைகள் & நிபந்தனைகள்',
      close: 'மூடு',
      lastUpdated: 'Shift at the North Pole உலாவி விளையாட்டின் தற்போதைய பதிப்பிற்குப் பொருந்தும்',
    },
  },
};
