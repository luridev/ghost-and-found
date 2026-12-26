<script setup lang="ts">
import GameButton from '@/game/components/GameButton/GameButton.vue';

defineOptions({ inheritAttrs: false });

const props = defineProps({ music: { type: Boolean, required: true } });
</script>

<template>
  <section
    v-bind="$attrs"
    class="MainMenu SafeArea"
    aria-label="Главное меню"
  >
    <GameButton
      class="MainMenu__sound"
      round
      action="music"
      label="Музыка"
      :icon="props.music ? 'music' : 'mute'"
      :pressed="props.music"
    />

    <div class="MainMenu__wordmark">
      <h1 aria-label="Ghost &amp; Found">
        <span>Ghost</span>

        <em>&amp;</em>

        <span>Found</span>
      </h1>

      <i aria-hidden="true"></i>
    </div>

    <nav
      class="MainMenu__actions"
      aria-label="Игра"
    >
      <GameButton
        primary
        action="play"
        icon="play"
        label="Играть"
      />

      <GameButton
        action="collection"
        icon="book"
        label="Коллекция"
      />

      <GameButton
        action="settings"
        icon="gear"
        label="Настройки"
        dialog
      />
    </nav>
  </section>
</template>

<style>
.MainMenu .MainMenu__sound {
  position: absolute;
  top: clamp(12px, 3dvh, 28px);
  right: min(5vw, 36px);
  z-index: 1;
  border: 1px solid #faccff6b;
  background: #200d30b8;
  color: #ffebff;
}

@supports (backdrop-filter: blur(8px)) {
  .MainMenu .MainMenu__sound {
    backdrop-filter: blur(8px);
  }
}

.MainMenu__wordmark {
  position: absolute;
  left: 54%;
  top: 29%;
  width: min(78vw, 45dvh, 450px);
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  flex-direction: column;
  isolation: isolate;
}

.MainMenu__wordmark::before {
  content: "";
  position: absolute;
  inset: -10% -14%;
  background: radial-gradient(ellipse closest-side, #351048e6 24%, #37075a66 65%, transparent);
  z-index: -1;
}

.MainMenu__wordmark h1 {
  width: 100%;
  position: relative;
  font: 700 min(19.2vw, 11dvh, 112px)/.79 "Playfair Display", serif;
  letter-spacing: -.055em;
  display: flex;
  flex-direction: column;
  filter: drop-shadow(0 2px #763879) drop-shadow(0 3px 4px #160525);
  padding-bottom: .15em;
}

.MainMenu__wordmark span {
  display: block;
  color: #ffddff;
  padding: .14em .04em .25em;
  margin: -.14em 0 -.19em;
}

@supports (background-clip: text) {
  .MainMenu__wordmark span {
    background: linear-gradient(#fff7fd 30%, #ffb8ff 83%);
    background-clip: text;
    color: transparent;
  }
}

.MainMenu__wordmark span:first-child {
  margin-left: 7%;
}

.MainMenu__wordmark span:last-child {
  text-align: right;
  margin-right: 5%;
}

.MainMenu__wordmark em {
  position: absolute;
  left: 12%;
  top: 61%;
  font: 400 .6em/.95 "Berkshire Swash", serif;
  transform: rotate(-12deg);
  color: #dea2ff;
}

.MainMenu__wordmark i {
  width: 57%;
  background: linear-gradient(90deg, transparent, #e59afa, transparent);
  height: 1px;
  position: relative;
  margin: 4% 0 0 15%;
}

.MainMenu__wordmark i::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 7px;
  height: 7px;
  border: 2px solid #591376;
  background: #ffe5ff;
  transform: translate(-50%, -50%) rotate(45deg);
  box-shadow: 0 0 10px #ffbaf2;
}

.MainMenu__actions {
  position: absolute;
  top: 64%;
  left: 65%;
  width: min(60vw, 35.5dvh, 302px);
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(9px, 1.8dvh, 19px);
}

.MainMenu__actions .GameButton {
  width: 94%;
  min-height: clamp(45px, 7.3dvh, 62px);
  font-size: clamp(15px, min(2.5dvh, 4.7vw), 20px);
}

.MainMenu__actions .GameButton_primary {
  width: 100%;
  min-height: clamp(56px, 9dvh, 78px);
  font-size: clamp(20px, min(3.9dvh, 7vw), 30px);
}

@media (aspect-ratio >= 4/5) {
  .MainMenu__wordmark {
    top: 30%;
    left: 55%;
    width: min(43vw, 46dvh, 430px);
  }

  .MainMenu__wordmark h1 {
    font-size: min(10.6vw, 11.4dvh, 106px);
  }

  .MainMenu__actions {
    top: 65%;
    left: 55%;
    width: min(43vw, 38dvh, 322px);
  }
}

@media (orientation: landscape) and (height <= 570px) {
  .MainMenu .MainMenu__sound {
    top: 7px;
    right: 12px;
  }

  .MainMenu__actions {
    left: 71.5%;
    width: min(40vw, 260px);
    top: 54%;
    gap: clamp(6px, 2.1dvh, 12px);
  }

  .MainMenu__actions .GameButton {
    min-height: clamp(39px, 12dvh, 50px);
  }

  .MainMenu__actions .GameButton_primary {
    min-height: 46px;
    height: clamp(46px, 15dvh, 60px);
  }

  .MainMenu__wordmark {
    top: 31%;
    left: 35%;
    width: min(30vw, 58dvh);
  }

  .MainMenu__wordmark h1 {
    font-size: min(7.4vw, 14dvh);
  }
}
</style>
