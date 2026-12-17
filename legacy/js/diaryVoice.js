(() => {
  'use strict';

  // UI specification preview. No microphone, network, or persistence.
  function init() {
    const open = document.getElementById('openDiaryVoice');
    const sheet = document.getElementById('diaryVoiceSheet');
    const body = sheet.querySelector('[data-voice-body]');
    const close = sheet.querySelector('[data-voice-close]');
    let timer;
    open.hidden = false;

    function cancel() {
      clearTimeout(timer);
      sheet.close();
    }

    function show(message, status, label, action) {
      body.innerHTML = '<p></p><p class="diary-voice-state" role="status"></p><div class="diary-voice-actions"><button class="btn" type="button">취소</button></div>';
      body.firstElementChild.textContent = message;
      body.querySelector('[role="status"]').textContent = status;
      const actions = body.lastElementChild;
      actions.firstElementChild.addEventListener('click', cancel);
      if (!label) { close.focus(); return; }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn main';
      button.textContent = label;
      button.addEventListener('click', action);
      actions.append(button);
      button.focus();
    }

    function analyze() {
      show('작업 내용을 분석하는 화면입니다.', '분석 중');
      timer = setTimeout(() => {
        show('분석 완료 후 기존 작업 카드에 결과가 입력되는 단계입니다.', '화면 미리보기', '확인', cancel);
      }, 750);
    }

    open.addEventListener('click', () => {
      sheet.showModal();
      show('작업 한 건의 내용과 실제 작업시간을 말해 주세요.', 'UI 미리보기', '녹음 시작', () => {
        show('작업 한 건의 내용과 실제 작업시간을 말해 주세요.', '녹음 중', '녹음 종료', analyze);
      });
    });
    close.addEventListener('click', cancel);
    sheet.addEventListener('cancel', event => { event.preventDefault(); cancel(); });
    window.addEventListener('pagehide', () => clearTimeout(timer));
  }

  window.ModooDiaryVoice = { init };
})();
