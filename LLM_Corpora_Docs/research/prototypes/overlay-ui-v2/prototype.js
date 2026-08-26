const shell = document.getElementById('llmc-overlay-prototype');
const workspace = shell.querySelector('.llmc-workspace-popover');
const closeWorkspace = shell.querySelector('.llmc-close-workspace');
const menuItems = [...shell.querySelectorAll('.llmc-menu-item')];
const researchNodes = [...shell.querySelectorAll('.llmc-node')];

const detail = {
  status: shell.querySelector('#detail-status'),
  title: shell.querySelector('#detail-title'),
  summary: shell.querySelector('#detail-summary'),
  iconUse: shell.querySelector('#detail-icon use'),
  effects: shell.querySelector('#detail-effects'),
  score: shell.querySelector('#detail-score'),
  compute: shell.querySelector('#detail-compute'),
  people: shell.querySelector('#detail-people'),
  time: shell.querySelector('#detail-time'),
  action: shell.querySelector('#research-action')
};

const researchData = {
  dataset: {
    status: '완료', title: '데이터 기반', icon: '#icon-coins',
    summary: '모델 학습을 위한 데이터 수집과 정제 체계를 완성했습니다.',
    effects: ['데이터 저장 용량 +15%', '기초 연구 점수 +5%'],
    score: '600 / 600', compute: '40 PFLOPS', people: '4명', time: '완료', action: '연구 완료', disabled: true
  },
  training: {
    status: '완료', title: '학습 파이프라인', icon: '#icon-chart',
    summary: '반복 가능한 학습과 평가 작업 흐름을 구축했습니다.',
    effects: ['학습 속도 +8%', 'GPU 효율 +5%'],
    score: '800 / 800', compute: '80 PFLOPS', people: '6명', time: '완료', action: '연구 완료', disabled: true
  },
  exploration: {
    status: '연구 가능', title: '데이터 탐색 I', icon: '#icon-search',
    summary: '대규모 데이터셋에서 유의미한 패턴을 탐색하고 추출하는 기초 기술입니다.',
    effects: ['데이터 처리 속도 +10%', '연구 점수 생성량 +5%'],
    score: '1,000 / 1,000', compute: '100 PFLOPS', people: '8명', time: '02:30:00', action: '연구 시작', disabled: false
  },
  language: {
    status: '연구 가능', title: '언어 추론 I', icon: '#icon-brain',
    summary: '문맥을 해석하고 단계적으로 답을 구성하는 기본 추론 능력을 연구합니다.',
    effects: ['모델 정확도 +6%', '계약 적합도 +4%'],
    score: '1,000 / 1,000', compute: '120 PFLOPS', people: '10명', time: '03:10:00', action: '연구 시작', disabled: false
  },
  code: {
    status: '연구 가능', title: '코드 생성 I', icon: '#icon-code',
    summary: '구조화된 명령을 코드로 변환하는 기초 생성 능력을 연구합니다.',
    effects: ['코드 계약 보상 +8%', '검증 속도 +5%'],
    score: '1,000 / 1,000', compute: '140 PFLOPS', people: '10명', time: '03:30:00', action: '연구 시작', disabled: false
  },
  alignment: {
    status: '잠김', title: '안전 정렬 II', icon: '#icon-lock',
    summary: '모델의 출력이 회사 정책과 고객 요구를 안정적으로 따르도록 정렬합니다.',
    effects: ['안전성 +12%', '고위험 계약 해금'],
    score: '1,250 / 2,000', compute: '220 PFLOPS', people: '14명', time: '--:--:--', action: '선행 연구 필요', disabled: true
  },
  agents: {
    status: '잠김', title: '자율 에이전트', icon: '#icon-lock',
    summary: '여러 단계의 작업을 계획하고 도구를 선택하는 자율 실행 능력입니다.',
    effects: ['복합 계약 해금', '자동화 효율 +15%'],
    score: '1,250 / 3,200', compute: '300 PFLOPS', people: '18명', time: '--:--:--', action: '선행 연구 필요', disabled: true
  },
  multimodal: {
    status: '잠김', title: '멀티모달 II', icon: '#icon-lock',
    summary: '텍스트와 시각 정보를 함께 처리하는 고급 모델 구조입니다.',
    effects: ['멀티모달 계약 해금', '모델 가치 +10%'],
    score: '1,250 / 2,800', compute: '280 PFLOPS', people: '16명', time: '--:--:--', action: '선행 연구 필요', disabled: true
  },
  singularity: {
    status: '잠김 · 최종 연구', title: '특이점', icon: '#icon-bolt',
    summary: '모든 핵심 연구 흐름이 합쳐지는 최종 목표입니다. 완료하면 현재 플레이가 종료됩니다.',
    effects: ['최종 엔딩 시작', '일반 운영 종료'],
    score: '1,250 / 100,000', compute: '12,000 PFLOPS', people: '128명', time: '--:--:--', action: '모든 선행 연구 필요', disabled: true
  }
};

function selectNode(node) {
  const data = researchData[node.dataset.node];
  if (!data) return;

  researchNodes.forEach((item) => {
    const isSelected = item === node;
    item.classList.toggle('is-selected', isSelected);
    item.setAttribute('aria-pressed', String(isSelected));
  });

  detail.status.textContent = data.status;
  detail.title.textContent = data.title;
  detail.summary.textContent = data.summary;
  detail.iconUse.setAttribute('href', data.icon);
  detail.effects.replaceChildren(...data.effects.map((effect) => {
    const item = document.createElement('li');
    item.textContent = effect;
    return item;
  }));
  detail.score.textContent = data.score;
  detail.compute.textContent = data.compute;
  detail.people.textContent = data.people;
  detail.time.textContent = data.time;
  detail.action.lastChild.textContent = data.action;
  detail.action.disabled = data.disabled;
}

researchNodes.forEach((node) => node.addEventListener('click', () => selectNode(node)));

menuItems.forEach((menu) => {
  menu.addEventListener('click', () => {
    menuItems.forEach((item) => {
      const isSelected = item === menu;
      item.classList.toggle('is-selected', isSelected);
      item.setAttribute('aria-pressed', String(isSelected));
    });

    shell.dataset.activeMenu = menu.dataset.menu;
    shell.classList.toggle('is-workspace-closed', menu.dataset.menu !== 'research');
  });
});

closeWorkspace.addEventListener('click', () => shell.classList.add('is-workspace-closed'));

detail.action.addEventListener('click', () => {
  detail.action.lastChild.textContent = '연구 시작됨';
  detail.action.disabled = true;
  detail.status.textContent = '진행 중';
});

workspace.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') shell.classList.add('is-workspace-closed');
});
