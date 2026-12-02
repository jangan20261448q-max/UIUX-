(() => {
  const exampleParkingLots = [
    {
      id: "jang-an-campus",
      name: "장안대학교 주차장",
      type: "공영",
      address: "경기도 화성시 봉담읍 삼천병마로 1182",
      distance: 0.2,
      isFree: true,
      fee: "무료",
      hours: "24시간 운영",
      position: { left: 57, top: 43 },
    },
    {
      id: "bongdam-lake",
      name: "봉담호수공원 공영주차장",
      type: "공영",
      address: "경기도 화성시 봉담읍 상리 22-1",
      distance: 2.4,
      isFree: false,
      fee: "최초 1시간 무료 · 이후 10분당 300원",
      hours: "매일 08:00–22:00",
      position: { left: 67, top: 32 },
    },
    {
      id: "bongdam-central",
      name: "봉담 중심상가 주차장",
      type: "민영",
      address: "경기도 화성시 봉담읍 동화길 51",
      distance: 3.1,
      isFree: false,
      fee: "30분 1,000원",
      hours: "매일 07:00–24:00",
      position: { left: 35, top: 38 },
    },
    {
      id: "eoullim",
      name: "봉담 어울림센터 주차장",
      type: "공영",
      address: "경기도 화성시 봉담읍 샘마을1길 7",
      distance: 4.2,
      isFree: true,
      fee: "무료",
      hours: "매일 09:00–21:00",
      position: { left: 28, top: 68 },
    },
    {
      id: "sang-ri",
      name: "상리 상가 주차장",
      type: "민영",
      address: "경기도 화성시 봉담읍 와우로 23",
      distance: 5.3,
      isFree: false,
      fee: "시간당 2,000원",
      hours: "24시간 운영",
      position: { left: 76, top: 62 },
    },
  ];

  const DEFAULT_PARKING_LOTS = exampleParkingLots.map((lot) => ({
    ...lot,
    isExample: true,
    isManaged: true,
  }));
  const CENTER_ADDRESS = "경기도 화성시 봉담읍 삼천병마로 1182";
  const PARKING_STORAGE_KEY = "parking-eodiga-managed-lots";
  const FAVORITES_KEY = "parking-eodiga-favorites";
  const SELECTED_PARKING_KEY = "parking-eodiga-selected-parking";
  let parkingLots = loadParkingLots();
  let kakaoParkingLots = [];
  const elements = {
    searchForm: document.querySelector("#search-form"),
    searchInput: document.querySelector("#search-input"),
    parkingList: document.querySelector("#parking-list"),
    mapMarkers: document.querySelector("#map-markers"),
    emptyState: document.querySelector("#empty-state"),
    emptyTitle: document.querySelector("#empty-title"),
    emptyDescription: document.querySelector("#empty-description"),
    resetButton: document.querySelector("#reset-button"),
    favoriteCount: document.querySelector("#favorite-count"),
    allCount: document.querySelector("#all-count"),
    panelTitle: document.querySelector("#panel-title"),
    resultSummary: document.querySelector("#result-summary"),
    mapCaption: document.querySelector("#map-caption"),
    mapCaptionText: document.querySelector("#map-caption-text"),
    radiusInput: document.querySelector("#radius-input"),
    radiusValue: document.querySelector("#radius-value"),
    mapCanvas: document.querySelector("#map-canvas"),
    mapDisclaimer: document.querySelector("#map-disclaimer"),
    dataNote: document.querySelector("#data-note"),
    locationButton: document.querySelector("#location-button"),
    toast: document.querySelector("#toast"),
    manageToggle: document.querySelector("#manage-toggle"),
    managePanel: document.querySelector("#manage-panel"),
    manageForm: document.querySelector("#parking-manage-form"),
    manageEditId: document.querySelector("#manage-edit-id"),
    manageName: document.querySelector("#manage-name"),
    manageAddress: document.querySelector("#manage-address"),
    manageType: document.querySelector("#manage-type"),
    managePrice: document.querySelector("#manage-price"),
    manageFee: document.querySelector("#manage-fee"),
    manageHours: document.querySelector("#manage-hours"),
    manageDistance: document.querySelector("#manage-distance"),
    manageSave: document.querySelector("#manage-save"),
    manageCancel: document.querySelector("#manage-cancel"),
    manageReset: document.querySelector("#manage-reset"),
  };

  const requiredElements = Object.entries(elements).filter(([, element]) => !element);
  if (requiredElements.length > 0) {
    console.error("주차장 화면에 필요한 HTML 요소를 찾을 수 없습니다:", requiredElements.map(([name]) => name));
    return;
  }

  const state = {
    type: "all",
    price: "all",
    view: "nearby",
    query: "",
    radius: 6,
    favorites: loadFavorites(),
    zoom: 1,
    panX: 0, 
    panY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false, 
    selectedMarkerId: null,
    toastTimer: null,
    radiusSearchTimer: null,
  };
  let kakaoMap = null;
  let kakaoPlaces = null;
  let kakaoCenter = null;
  let kakaoRadiusCircle = null;
  let kakaoMarkers = [];
  let kakaoInfoWindow = null;
  let usingKakaoMap = false;
  let placesRequestId = 0;

  function loadParkingLots() {
    try {
      const saved = localStorage.getItem(PARKING_STORAGE_KEY);
      if (saved === null) return DEFAULT_PARKING_LOTS.map((lot) => ({ ...lot }));

      const parsed = JSON.parse(saved);
      const isValidList = Array.isArray(parsed) && parsed.every((lot) =>
        lot
        && typeof lot.id === "string"
        && typeof lot.name === "string"
        && typeof lot.address === "string"
        && typeof lot.type === "string"
        && (lot.isFree === true || lot.isFree === false || lot.isFree === null)
        && Number.isFinite(lot.distance)
        && typeof lot.fee === "string"
        && typeof lot.hours === "string",
      );
      if (!isValidList) throw new TypeError("저장된 주차장 데이터 형식이 올바르지 않습니다.");

      return parsed.map((lot) => ({ ...lot, type: ["공영", "민영", "기타"].includes(lot.type) ? lot.type : "기타", isManaged: true }));
    } catch (error) {
      console.error("저장된 주차장 데이터를 불러오지 못했습니다.", error);
      return DEFAULT_PARKING_LOTS.map((lot) => ({ ...lot }));
    }
  }

  function saveParkingLots(lots) {
    try {
      localStorage.setItem(PARKING_STORAGE_KEY, JSON.stringify(lots));
      return true;
    } catch (error) {
      console.error("주차장 데이터를 저장하지 못했습니다.", error);
      showToast("주차장 데이터를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.");
      return false;
    }
  }

  function loadFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      return new Set(Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : []);
    } catch (error) {
      console.error("즐겨찾기를 불러오지 못했습니다.", error);
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
    } catch (error) {
      console.error("즐겨찾기를 저장하지 못했습니다.", error);
      showToast("즐겨찾기를 저장하지 못했어요.");
    }
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function getAllParkingLots() {
    return usingKakaoMap
      ? [...kakaoParkingLots, ...parkingLots.filter((lot) => lot.isUserManaged === true)]
      : parkingLots;
  }

  function getVisibleParkingLots() {
    const query = state.query.trim().toLocaleLowerCase("ko");

    return getAllParkingLots().filter((lot) => {
      const matchesType = state.type === "all" || lot.type === state.type;
      const matchesRadius = lot.distance <= state.radius;
      const matchesPrice = state.price === "all"
        || (state.price === "free" && lot.isFree === true)
        || (state.price === "paid" && lot.isFree === false);
      const matchesView = state.view !== "favorites" || state.favorites.has(lot.id);
      const searchableText = `${lot.name} ${lot.type} ${lot.address}`.toLocaleLowerCase("ko");
      const matchesQuery = !query || searchableText.includes(query);

      return matchesType && matchesRadius && matchesPrice && matchesView && matchesQuery;
    });
  }

  function renderParkingCard(lot) {
    const card = createElement("article", "parking-card");
    card.dataset.parkingId = lot.id;

    const heading = createElement("div", "parking-card-heading");
    const title = createElement("h2", "parking-name");
    const favoriteButton = createElement(
      "button",
      `favorite-button${state.favorites.has(lot.id) ? " is-favorite" : ""}`,
      state.favorites.has(lot.id) ? "♥" : "♡",
    );
    favoriteButton.type = "button";
    favoriteButton.dataset.favoriteId = lot.id;
    favoriteButton.setAttribute(
      "aria-label",
      state.favorites.has(lot.id) ? `${lot.name} 즐겨찾기 해제` : `${lot.name} 즐겨찾기 추가`,
    );
    favoriteButton.setAttribute("aria-pressed", String(state.favorites.has(lot.id)));
    heading.append(title, favoriteButton);
    const titleLink = createDetailLink(lot, "parking-name-link", lot.name);
    title.append(titleLink);

    const typeLabel = ["공영", "민영", "기타"].includes(lot.type) ? lot.type : "기타";
    const typeClass = lot.type === "공영" ? "public" : lot.type === "민영" ? "private" : "unknown";
    const priceLabel = lot.isFree === null ? "요금 정보 없음" : lot.isFree ? "무료" : "유료";
    const badges = createElement("div", "parking-badges");
    badges.append(
      createElement("span", `parking-type type-${typeClass}`, typeLabel),
      createElement("span", `parking-price${lot.isFree === true ? " is-free" : ""}`, priceLabel),
    );

    const details = createElement("div", "parking-details");
    details.append(
      createElement("p", "parking-address", lot.address),
      createElement("p", "parking-distance", `${lot.distance.toFixed(1)}km · ${lot.hours}`),
      createElement("p", "parking-fee", lot.fee),
    );
    card.append(heading, badges, details, createDetailLink(lot, "parking-detail-link", "상세정보 보기"));
    if (lot.isManaged) {
      const actions = createElement("div", "parking-admin-actions");
      const editButton = createElement("button", "", "수정");
      editButton.type = "button";
      editButton.dataset.editParking = lot.id;
      const deleteButton = createElement("button", "parking-delete", "삭제");
      deleteButton.type = "button";
      deleteButton.dataset.deleteParking = lot.id;
      actions.append(editButton, deleteButton);
      card.append(actions);
    }
    return card;
  }

  function createDetailLink(lot, className, label) {
    const link = createElement("a", className, label);
    link.href = `detail.html?id=${encodeURIComponent(lot.id)}`;
    link.addEventListener("click", (event) => {
      try {
        sessionStorage.setItem(SELECTED_PARKING_KEY, JSON.stringify(lot));
      } catch (error) {
        event.preventDefault();
        console.error("선택한 주차장 정보를 전달하지 못했습니다.", error);
        showToast("상세정보를 열지 못했어요. 브라우저 저장 설정을 확인해 주세요.");
      }
    });
    return link;
  }

  function renderMarker(lot, index) {
    const markerType = lot.type === "공영" ? "public" : lot.type === "민영" ? "private" : "unknown";
    const marker = createElement("button", `map-marker marker-${markerType}`, String(index + 1));
    marker.type = "button";
    marker.dataset.markerId = lot.id;
    marker.style.left = `${lot.position.left}%`;
    marker.style.top = `${lot.position.top}%`;
    marker.setAttribute("aria-label", `${lot.name}, ${lot.distance.toFixed(1)}km`);
    marker.title = lot.name;
    return marker;
  }

  let mapInfoCard = null;

  function ensureMapInfoCard() {
    if (mapInfoCard) return mapInfoCard;

    const card = createElement("aside", "map-info-card");
    card.id = "map-info-card";
    card.hidden = true;
    card.setAttribute("aria-live", "polite");

    const head = createElement("div", "map-info-head");
    const title = createElement("h2", "map-info-title");
    const closeButton = createElement("button", "map-info-close", "✕");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "선택한 주차장 정보 닫기");
    closeButton.addEventListener("click", () => {
      state.selectedMarkerId = null;
      renderMapInfoCard();
      syncMarkerSelection();
    });
    head.append(title, closeButton);

    const badges = createElement("div", "map-info-badges");
    const meta = createElement("div", "map-info-meta");
    const addressEl = createElement("p");
    const distanceHoursEl = createElement("p");
    const feeEl = createElement("p");
    meta.append(addressEl, distanceHoursEl, feeEl);

    const actions = createElement("div", "map-info-actions");
    card.append(head, badges, meta, actions);
    elements.mapCanvas.append(card);

    mapInfoCard = { card, title, badges, addressEl, distanceHoursEl, feeEl, actions };
    return mapInfoCard;
  }

  function syncMarkerSelection() {
    elements.mapMarkers.querySelectorAll("[data-marker-id]").forEach((marker) => {
      const active = marker.dataset.markerId === state.selectedMarkerId;
      marker.classList.toggle("is-selected", active);
      marker.setAttribute("aria-pressed", String(active));
    });
  }

  function renderMapInfoCard(visibleLots = getVisibleParkingLots()) {
    const info = ensureMapInfoCard();
    if (usingKakaoMap || !state.selectedMarkerId) {
      info.card.hidden = true;
      return;
    }

    const lot = visibleLots.find((item) => item.id === state.selectedMarkerId);
    if (!lot) {
      state.selectedMarkerId = null;
      info.card.hidden = true;
      return;
    }

    info.title.textContent = lot.name;

    const typeLabel = ["공영", "민영", "기타"].includes(lot.type) ? lot.type : "기타";
    const typeClass = lot.type === "공영" ? "public" : lot.type === "민영" ? "private" : "unknown";
    const priceLabel = lot.isFree === null ? "요금 정보 없음" : lot.isFree ? "무료" : "유료";
    info.badges.replaceChildren(
      createElement("span", `parking-type type-${typeClass}`, typeLabel),
      createElement("span", `parking-price${lot.isFree === true ? " is-free" : ""}`, priceLabel),
    );

    info.addressEl.textContent = lot.address;
    info.distanceHoursEl.textContent = `${lot.distance.toFixed(1)}km · ${lot.hours}`;
    info.feeEl.textContent = lot.fee;

    const detailLink = createDetailLink(lot, "map-info-link", "상세정보 보기 →");
    info.actions.replaceChildren(detailLink);
    info.card.hidden = false;
  }

function applyExampleMapTransform() {
    if (usingKakaoMap) return;
    elements.mapCanvas.style.setProperty("--map-zoom", state.zoom.toFixed(2));
    elements.mapCanvas.style.setProperty("--map-pan-x", `${Math.round(state.panX)}px`);
    elements.mapCanvas.style.setProperty("--map-pan-y", `${Math.round(state.panY)}px`);
  }

  function resetExampleMapView() {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    state.isDragging = false;
    elements.mapCanvas.classList.remove("is-dragging");
    applyExampleMapTransform();
  }

  function setExampleMapZoom(nextZoom, showMessage = true) {
    const clamped = Math.min(1.6, Math.max(0.8, Number(nextZoom.toFixed(2))));
    state.zoom = clamped;
    applyExampleMapTransform();
    if (showMessage) {
      showToast(state.zoom === 1 ? "지도 기본 배율" : `지도 ${Math.round(state.zoom * 100)}%`);
    }
  }
  
  function createKakaoMarkerImage(type, index) {
    const colors = {
      공영: "#7e8d58",
      민영: "#7757a6",
      unknown: "#7b8580",
    };
    const color = colors[type] || colors.unknown;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="44" viewBox="0 0 38 44"><path d="M19 1C9.1 1 1 9.1 1 19c0 12.2 18 24 18 24s18-11.8 18-24C37 9.1 28.9 1 19 1Z" fill="${color}" stroke="white" stroke-width="2"/><text x="19" y="24" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="white">${index + 1}</text></svg>`;
    const image = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return new window.kakao.maps.MarkerImage(
      image,
      new window.kakao.maps.Size(38, 44),
      { offset: new window.kakao.maps.Point(19, 42) },
    );
  }

  function createInfoWindowContent(lot) {
    const content = createElement("div", "kakao-info-window");
    const title = createElement("strong", "kakao-info-title", lot.name);
    const type = createElement(
      "span",
      `kakao-info-type ${lot.type === "공영" ? "type-public" : lot.type === "민영" ? "type-private" : "type-unknown"}`,
      ["공영", "민영", "기타"].includes(lot.type) ? lot.type : "기타",
    );
    const address = createElement("span", "kakao-info-address", lot.address);
    content.append(title, type, address);
    content.append(createDetailLink(lot, "kakao-info-link", "상세정보 보기"));
    if (lot.placeUrl) {
      const link = createElement("a", "kakao-info-link", "카카오맵에서 보기");
      link.href = lot.placeUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      content.append(link);
    }
    return content;
  }

  function renderKakaoMarkers(lots) {
    kakaoMarkers.forEach((marker) => marker.setMap(null));
    kakaoMarkers = [];
    if (!kakaoMap || !window.kakao) return;

    lots.forEach((lot, index) => {
      if (!lot.position) return;
      const position = new window.kakao.maps.LatLng(lot.position.lat, lot.position.lng);
      const marker = new window.kakao.maps.Marker({
        map: kakaoMap,
        position,
        title: lot.name,
        image: createKakaoMarkerImage(lot.type, index),
      });
      window.kakao.maps.event.addListener(marker, "click", () => {
        kakaoMap.setCenter(position);
        kakaoMap.setLevel(4);
        if (kakaoRadiusCircle) kakaoRadiusCircle.setPosition(position);
        if (kakaoInfoWindow) kakaoInfoWindow.close();
        kakaoInfoWindow = new window.kakao.maps.InfoWindow({
          content: createInfoWindowContent(lot),
          removable: true,
        });
        kakaoInfoWindow.open(kakaoMap, marker);

        const card = elements.parkingList.querySelector(
          `[data-parking-id="${CSS.escape(lot.id)}"]`,
        );
        if (card) {
          card.classList.add("is-highlighted");
          window.setTimeout(() => card.classList.remove("is-highlighted"), 1400);
        }
      });
      kakaoMarkers.push(marker);
    });
  }

  function render() {
    const visibleLots = getVisibleParkingLots();
    const isFavoritesView = state.view === "favorites";

    elements.parkingList.replaceChildren(...visibleLots.map(renderParkingCard));
    if (usingKakaoMap) {
      elements.mapMarkers.replaceChildren();
      renderKakaoMarkers(visibleLots.filter((lot) =>
        lot.position && Number.isFinite(lot.position.lat) && Number.isFinite(lot.position.lng),
      ));
    } else {
      elements.mapMarkers.replaceChildren(...visibleLots
        .filter((lot) => lot.position && Number.isFinite(lot.position.left) && Number.isFinite(lot.position.top))
        .map(renderMarker));
    }
    syncMarkerSelection();
    renderMapInfoCard(visibleLots);
    elements.favoriteCount.textContent = String(state.favorites.size);
    elements.allCount.textContent = String(getAllParkingLots().length);
    elements.radiusValue.textContent = `${state.radius}km`;
    elements.mapCanvas.style.setProperty(
      "--radius-scale",
      Math.min(1.3, Math.max(0.55, Math.sqrt(state.radius / 6))).toFixed(2),
    );
    if (!usingKakaoMap) {
      applyExampleMapTransform();
    }
    elements.panelTitle.textContent = isFavoritesView ? "즐겨찾기" : "주변 주차장";
    elements.resultSummary.textContent = isFavoritesView
      ? `즐겨찾기 ${visibleLots.length}곳`
      : `${usingKakaoMap ? "카카오맵 검색 결과" : "예시 데이터"} · 반경 ${state.radius}km · ${visibleLots.length}곳`;
    elements.mapCaptionText.textContent = usingKakaoMap
      ? `${isFavoritesView ? "즐겨찾기" : "카카오맵"} · 반경 ${state.radius}km`
      : `예시 지도 · 반경 ${state.radius}km`;
    if (usingKakaoMap) {
      elements.mapDisclaimer.textContent = `카카오맵 · 반경 ${state.radius}km 주차장 검색`;
    }
    elements.dataNote.textContent = usingKakaoMap
      ? "카카오 검색 결과와 직접 등록한 정보가 함께 표시됩니다. 직접 등록한 정보는 실제 좌표가 없어 지도 마커에는 표시되지 않습니다."
      : "현재 목록은 예시 정보입니다. 직접 등록한 정보는 이 브라우저에 저장되며, 지도 마커에는 표시되지 않습니다.";
    document.querySelectorAll("[data-price-filter]").forEach((button) => {
      button.disabled = usingKakaoMap;
      button.title = usingKakaoMap ? "카카오 장소 검색에서는 요금 정보를 제공하지 않습니다." : "";
    });

    const isEmpty = visibleLots.length === 0;
    elements.emptyState.hidden = !isEmpty;
    if (isEmpty && isFavoritesView && state.favorites.size === 0) {
      elements.emptyTitle.textContent = "즐겨찾기가 없어요";
      elements.emptyDescription.textContent = "마음에 드는 주차장의 하트를 눌러 저장해 보세요.";
    } else {
      elements.emptyTitle.textContent = "주차장이 없어요";
      elements.emptyDescription.textContent = "검색어나 필터를 바꿔 다시 찾아보세요.";
    }

    document.querySelectorAll("[data-view]").forEach((button) => {
      const active = button.dataset.view === state.view;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 2200);
  }

  function resetManageForm() {
    elements.manageForm.reset();
    elements.manageEditId.value = "";
    elements.manageSave.textContent = "주차장 등록";
    elements.manageCancel.hidden = true;
  }

  function openManagePanel() {
    elements.managePanel.hidden = false;
    elements.manageToggle.setAttribute("aria-expanded", "true");
  }

  function startParkingEdit(lot) {
    elements.manageEditId.value = lot.id;
    elements.manageName.value = lot.name;
    elements.manageAddress.value = lot.address;
    elements.manageType.value = lot.type;
    elements.managePrice.value = lot.isFree === true ? "free" : lot.isFree === false ? "paid" : "unknown";
    elements.manageFee.value = lot.fee === "요금 정보 없음" || lot.fee === "무료" ? "" : lot.fee;
    elements.manageHours.value = lot.hours;
    elements.manageDistance.value = String(lot.distance);
    elements.manageSave.textContent = "수정 저장";
    elements.manageCancel.hidden = false;
    openManagePanel();
    elements.managePanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    elements.manageName.focus();
  }

  function readManagedParkingFromForm(id, existingLot) {
    const name = elements.manageName.value.trim();
    const address = elements.manageAddress.value.trim();
    const distance = Number(elements.manageDistance.value);
    if (!name || !address || !Number.isFinite(distance) || distance < 0 || distance > 20) {
      showToast("이름, 주소와 0~20km 사이의 거리를 입력해 주세요.");
      return null;
    }

    const price = elements.managePrice.value;
    const isFree = price === "free" ? true : price === "paid" ? false : null;
    const enteredFee = elements.manageFee.value.trim();
    const fee = enteredFee
      || (isFree === true ? "무료" : isFree === false ? "요금 정보 확인 필요" : "요금 정보 없음");

    return {
      ...(existingLot || {}),
      id,
      name,
      type: elements.manageType.value,
      address,
      distance,
      isFree,
      fee,
      hours: elements.manageHours.value.trim() || "운영 시간 정보 없음",
      isExample: existingLot ? existingLot.isExample : false,
      isUserManaged: existingLot ? existingLot.isUserManaged === true : true,
      isManaged: true,
    };
  }

  function deleteManagedParking(id) {
    const lot = parkingLots.find((item) => item.id === id);
    if (!lot) {
      console.error("삭제할 주차장 데이터를 찾을 수 없습니다.", id);
      showToast("주차장 정보를 찾지 못했어요.");
      return;
    }
    if (!window.confirm(`"${lot.name}"을(를) 삭제할까요?`)) return;

    const nextParkingLots = parkingLots.filter((item) => item.id !== id);
    if (!saveParkingLots(nextParkingLots)) return;
    parkingLots = nextParkingLots;
    state.favorites.delete(id);
    saveFavorites();
    if (state.selectedMarkerId === id) {
      state.selectedMarkerId = null;
    }
    render();
    showToast("주차장을 삭제했어요.");
  }

  function setSelectedFilter(selector, value, attribute) {
    document.querySelectorAll(selector).forEach((button) => {
      const selected = button.getAttribute(attribute) === value;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function classifyPlace(place) {
    const searchableText = `${place.place_name || ""} ${place.category_name || ""}`;
    if (searchableText.includes("공영")) return "공영";
    if (searchableText.includes("민영")) return "민영";
    return "미분류";
  }

  function searchKakaoPlaces(keyword) {
    if (!kakaoPlaces || !kakaoMap || !window.kakao) return;
    const requestId = ++placesRequestId;
    kakaoPlaces.keywordSearch(keyword, (results, status) => {
      if (requestId !== placesRequestId) return;
      if (status === window.kakao.maps.services.Status.ZERO_RESULT) {
        kakaoParkingLots = [];
        render();
        return;
      }
      if (status !== window.kakao.maps.services.Status.OK) {
        console.error("카카오 장소 검색에 실패했습니다.", status);
        showToast("카카오 장소 검색에 실패했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }

      kakaoParkingLots = results.map((place) => ({
        id: `kakao-${place.id}`,
        name: place.place_name,
        type: classifyPlace(place),
        address: place.road_address_name || place.address_name || "주소 정보 없음",
        distance: Number(place.distance || 0) / 1000,
        isFree: null,
        fee: "요금 정보 없음",
        hours: "카카오 장소 검색 결과",
        isExample: false,
        placeUrl: place.place_url,
        position: { lat: Number(place.y), lng: Number(place.x) },
      }));
      render();
    }, {
      location: kakaoMap.getCenter(),
      radius: state.radius * 1000,
      sort: window.kakao.maps.services.SortBy.DISTANCE,
    });
  }

  function getMapLevelForRadius(radius) {
    return Math.max(3, Math.min(10, Math.round(7 + Math.log2(radius / 6) * 1.5)));
  }

  function setKakaoMapCenter(coordinates) {
    kakaoCenter = new window.kakao.maps.LatLng(Number(coordinates.y), Number(coordinates.x));
    kakaoMap = new window.kakao.maps.Map(document.querySelector("#kakao-map"), {
      center: kakaoCenter,
      level: getMapLevelForRadius(state.radius),
    });
    kakaoPlaces = new window.kakao.maps.services.Places(kakaoMap);
    kakaoInfoWindow = new window.kakao.maps.InfoWindow({ zIndex: 5 });
    kakaoRadiusCircle = new window.kakao.maps.Circle({
      center: kakaoCenter,
      radius: state.radius * 1000,
      strokeWeight: 2,
      strokeColor: "#7e8d58",
      strokeOpacity: 0.7,
      fillColor: "#7e8d58",
      fillOpacity: 0.08,
      map: kakaoMap,
    });
    usingKakaoMap = true;
    elements.mapCanvas.classList.add("has-kakao-map");
    elements.mapDisclaimer.textContent = `카카오맵 · 반경 ${state.radius}km 주차장 검색`;
    searchKakaoPlaces("주차장");
  }

  function findMapCenter() {
    const geocoder = new window.kakao.maps.services.Geocoder();
    geocoder.addressSearch(CENTER_ADDRESS, (results, status) => {
      if (status === window.kakao.maps.services.Status.OK && results.length > 0) {
        setKakaoMapCenter(results[0]);
        return;
      }

      const places = new window.kakao.maps.services.Places();
      places.keywordSearch("장안대학교", (resultsByName, placeStatus) => {
        if (placeStatus === window.kakao.maps.services.Status.OK && resultsByName.length > 0) {
          setKakaoMapCenter(resultsByName[0]);
          return;
        }
        console.error("장안대학교의 지도 좌표를 찾지 못했습니다.", status, placeStatus);
        elements.mapDisclaimer.textContent = "장안대학교 위치를 찾지 못했습니다. 주소를 확인해 주세요.";
        showToast("지도 기준 위치를 찾지 못했어요.");
      });
    });
  }

  function loadKakaoMap() {
    if (window.location.protocol === "file:") {
      elements.mapDisclaimer.textContent = "파일을 직접 열어서는 카카오 지도를 사용할 수 없습니다. Live Server로 실행한 뒤, 해당 사이트 도메인을 카카오 Developers > 플랫폼 > Web에 등록해 주세요.";
      return;
    }

    const keyMeta = document.querySelector('meta[name="kakao-map-app-key"]');
    const appKey = keyMeta ? keyMeta.content.trim() : "";
    if (!appKey) {
      elements.mapDisclaimer.textContent = "카카오 JavaScript 키 필요 · html/index.html의 kakao-map-app-key에 입력하고 등록한 주소에서 실행해 주세요";
      return;
    }

    const sdk = document.createElement("script");
    sdk.async = true;
    sdk.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false&libraries=services`;
    sdk.onload = () => {
      if (!window.kakao || !window.kakao.maps) {
        console.error("카카오 지도 SDK를 초기화하지 못했습니다. 앱 키와 등록 도메인을 확인해 주세요.");
        elements.mapDisclaimer.textContent = "카카오 지도 SDK 초기화 실패 · 앱 키와 도메인 설정을 확인해 주세요";
        return;
      }
      window.kakao.maps.load(findMapCenter);
    };
    sdk.onerror = (error) => {
      console.error("카카오 지도 SDK를 불러오지 못했습니다.", error);
      elements.mapDisclaimer.textContent = "카카오 지도 SDK를 불러오지 못했습니다. JavaScript 키, 카카오 Developers에 등록한 Web 도메인, 인터넷 연결을 확인해 주세요.";
      showToast("카카오 지도 연결 실패: 키와 Web 도메인 설정을 확인해 주세요.");
    };
    document.head.append(sdk);
  }

  elements.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    state.query = elements.searchInput.value;
    render();
    if (usingKakaoMap) searchKakaoPlaces(state.query.trim() || "주차장");
  });

  elements.searchInput.addEventListener("input", () => {
    state.query = elements.searchInput.value;
    render();
  });

  document.querySelectorAll("[data-type-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.type = button.dataset.typeFilter;
      setSelectedFilter("[data-type-filter]", state.type, "data-type-filter");
      render();
    });
  });

  document.querySelectorAll("[data-price-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.price = button.dataset.priceFilter;
      setSelectedFilter("[data-price-filter]", state.price, "data-price-filter");
      render();
    });
  });

  elements.radiusInput.addEventListener("input", () => {
    state.radius = Number(elements.radiusInput.value);
    render();

    if (kakaoMap) {
      kakaoMap.setLevel(getMapLevelForRadius(state.radius));
      if (kakaoRadiusCircle) kakaoRadiusCircle.setRadius(state.radius * 1000);
    }

    if (usingKakaoMap) {
      window.clearTimeout(state.radiusSearchTimer);
      state.radiusSearchTimer = window.setTimeout(() => {
        searchKakaoPlaces(state.query.trim() || "주차장");
      }, 250);
    }
  });

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      render();
    });
  });

  elements.manageToggle.addEventListener("click", () => {
    const isOpen = elements.managePanel.hidden;
    elements.managePanel.hidden = !isOpen;
    elements.manageToggle.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) elements.manageName.focus();
  });

  elements.manageForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const editingId = elements.manageEditId.value;
    const id = editingId || `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const existingLot = parkingLots.find((lot) => lot.id === id);
    if (editingId && !existingLot) {
      console.error("수정할 주차장 데이터를 찾을 수 없습니다.", editingId);
      showToast("수정할 주차장 정보를 찾지 못했어요.");
      resetManageForm();
      return;
    }

    const lot = readManagedParkingFromForm(id, existingLot);
    if (!lot) return;
    const nextParkingLots = existingLot
      ? parkingLots.map((item) => item.id === id ? lot : item)
      : [lot, ...parkingLots];
    if (!saveParkingLots(nextParkingLots)) return;

    parkingLots = nextParkingLots;
    resetManageForm();
    render();
    showToast(existingLot ? "주차장 정보를 수정했어요." : "주차장을 등록했어요.");
  });

  elements.manageCancel.addEventListener("click", resetManageForm);

  elements.manageReset.addEventListener("click", () => {
    if (!window.confirm("직접 등록하거나 수정한 정보를 지우고 기본 데이터로 복원할까요?")) return;
    const restoredLots = DEFAULT_PARKING_LOTS.map((lot) => ({ ...lot }));
    if (!saveParkingLots(restoredLots)) return;

    parkingLots = restoredLots;
    const restoredIds = new Set(restoredLots.map((lot) => lot.id));
    state.favorites = new Set([...state.favorites].filter((id) => restoredIds.has(id)));
    saveFavorites();
    state.selectedMarkerId = null;
    resetManageForm();
    render();
    showToast("기본 주차장 데이터를 복원했어요.");
  });

  elements.parkingList.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-favorite-id]");
    if (favoriteButton) {
      const id = favoriteButton.dataset.favoriteId;
      if (state.favorites.has(id)) {
        state.favorites.delete(id);
        showToast("즐겨찾기에서 삭제했어요.");
      } else {
        state.favorites.add(id);
        showToast("즐겨찾기에 추가했어요.");
      }
      saveFavorites();
      render();
      return;
    }

    const editButton = event.target.closest("[data-edit-parking]");
    if (editButton) {
      const lot = parkingLots.find((item) => item.id === editButton.dataset.editParking);
      if (lot) startParkingEdit(lot);
      return;
    }

    const deleteButton = event.target.closest("[data-delete-parking]");
    if (deleteButton) deleteManagedParking(deleteButton.dataset.deleteParking);
  });

  elements.mapMarkers.addEventListener("click", (event) => {
    const marker = event.target.closest("[data-marker-id]");
    if (!marker) return;

    const markerId = marker.dataset.markerId;
    state.selectedMarkerId = markerId;
    syncMarkerSelection();
    renderMapInfoCard();

    const card = elements.parkingList.querySelector(`[data-parking-id="${CSS.escape(markerId)}"]`);
    if (card) {
      card.classList.add("is-highlighted");
      window.setTimeout(() => card.classList.remove("is-highlighted"), 1400);
    }
  });

  elements.resetButton.addEventListener("click", () => {
    state.type = "all";
    state.price = "all";
    state.view = "nearby";
    state.query = "";
    state.radius = 6;
    elements.searchInput.value = "";
    elements.radiusInput.value = "6";
    setSelectedFilter("[data-type-filter]", "all", "data-type-filter");
    setSelectedFilter("[data-price-filter]", "all", "data-price-filter");
    render();
    if (usingKakaoMap) {
      kakaoMap.setLevel(getMapLevelForRadius(state.radius));
      if (kakaoRadiusCircle) kakaoRadiusCircle.setRadius(state.radius * 1000);
      searchKakaoPlaces("주차장");
    }
  });

  elements.locationButton.addEventListener("click", () => {
    if (kakaoMap && kakaoCenter) {
      kakaoMap.setCenter(kakaoCenter);
      kakaoMap.setLevel(getMapLevelForRadius(state.radius));
      if (kakaoRadiusCircle) {
        kakaoRadiusCircle.setPosition(kakaoCenter);
        kakaoRadiusCircle.setRadius(state.radius * 1000);
      }
      searchKakaoPlaces(state.query.trim() || "주차장");
    } else {
      resetExampleMapView();
      elements.mapCanvas.scrollIntoView({ behavior: "smooth", block: "nearest" });
      showToast("장안대학교 기준 예시 위치입니다.");
    }
  });

  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      if (kakaoMap) {
        const levelChange = button.dataset.zoom === "in" ? -1 : 1;
        kakaoMap.setLevel(Math.max(1, Math.min(14, kakaoMap.getLevel() + levelChange)));
        return;
      }
      const delta = button.dataset.zoom === "in" ? 0.1 : -0.1;
      setExampleMapZoom(state.zoom + delta, true);
    });
  });

elements.mapCanvas.addEventListener("pointerdown", (event) => {
    if (usingKakaoMap || event.button !== 0) return;
    if (event.target.closest("button, a, input, select, textarea, #map-info-card")) return;

    state.isDragging = true;
    state.dragMoved = false;
    state.dragStartX = event.clientX - state.panX;
    state.dragStartY = event.clientY - state.panY;
    elements.mapCanvas.classList.add("is-dragging");
    elements.mapCanvas.setPointerCapture(event.pointerId);
  });

  elements.mapCanvas.addEventListener("pointermove", (event) => {
    if (usingKakaoMap || !state.isDragging) return;

    const nextX = event.clientX - state.dragStartX;
    const nextY = event.clientY - state.dragStartY;
    const maxPan = 220 * state.zoom;

    if (Math.abs(nextX - state.panX) > 2 || Math.abs(nextY - state.panY) > 2) {
      state.dragMoved = true;
    }

    state.panX = Math.max(-maxPan, Math.min(maxPan, nextX));
    state.panY = Math.max(-maxPan, Math.min(maxPan, nextY));
    applyExampleMapTransform();
  });

  function stopMapDragging(event) {
    if (!state.isDragging) return;
    state.isDragging = false;
    elements.mapCanvas.classList.remove("is-dragging");
    if (event && elements.mapCanvas.hasPointerCapture(event.pointerId)) {
      elements.mapCanvas.releasePointerCapture(event.pointerId);
    }
    if (state.dragMoved) {
      window.setTimeout(() => {
        state.dragMoved = false;
      }, 0);
    }
  }

  elements.mapCanvas.addEventListener("pointerup", stopMapDragging);
  elements.mapCanvas.addEventListener("pointercancel", stopMapDragging);

  elements.mapCanvas.addEventListener("wheel", (event) => {
    if (usingKakaoMap) return;
    event.preventDefault();
    const step = event.deltaY < 0 ? 0.1 : -0.1;
    setExampleMapZoom(state.zoom + step, false);
  }, { passive: false });

  render();
  loadKakaoMap();
})();
