(() => {
  const SELECTED_PARKING_KEY = "parking-eodiga-selected-parking";
  const elements = {
    content: document.querySelector("#detail-content"),
    empty: document.querySelector("#detail-empty"),
    title: document.querySelector("#detail-title"),
    badges: document.querySelector("#detail-badges"),
    capacity: document.querySelector("#capacity-value"),
    capacityNote: document.querySelector("#capacity-note"),
    address: document.querySelector("#detail-address"),
    distance: document.querySelector("#detail-distance"),
    hours: document.querySelector("#detail-hours"),
    fee: document.querySelector("#detail-fee"),
    mapLink: document.querySelector("#detail-map-link"),
    emptyMessage: document.querySelector("#detail-empty-message"),
  };
  const requestedId = new URLSearchParams(window.location.search).get("id");
  let parking = null;

  try {
    parking = JSON.parse(sessionStorage.getItem(SELECTED_PARKING_KEY) || "null");
  } catch (error) {
    console.error("선택한 주차장 정보를 읽지 못했습니다.", error);
    elements.emptyMessage.textContent = "브라우저에서 선택한 주차장 정보를 불러오지 못했습니다. 검색 목록에서 다시 선택해 주세요.";
  }

  if (!parking || !requestedId || parking.id !== requestedId) {
    return;
  }

  const hasCapacity = Number.isInteger(parking.capacity) && parking.capacity >= 0;
  elements.content.hidden = false;
  elements.empty.hidden = true;
  elements.title.textContent = parking.name || "이름 정보 없음";

  const typeLabel = parking.type === "공영" || parking.type === "민영" ? parking.type : "종류 정보 없음";
  const typeClass = parking.type === "공영" ? "type-public" : parking.type === "민영" ? "type-private" : "type-unknown";
  const typeBadge = document.createElement("span");
  typeBadge.className = `detail-badge ${typeClass}`;
  typeBadge.textContent = typeLabel;
  elements.badges.append(typeBadge);

  if (parking.isExample) {
    const exampleBadge = document.createElement("span");
    exampleBadge.className = "detail-badge detail-badge-example";
    exampleBadge.textContent = "예시 데이터";
    elements.badges.append(exampleBadge);
  }

  if (parking.isUserManaged) {
    const managedBadge = document.createElement("span");
    managedBadge.className = "detail-badge detail-badge-managed";
    managedBadge.textContent = "직접 등록";
    elements.badges.append(managedBadge);
  }

  elements.capacity.textContent = hasCapacity ? `${parking.capacity.toLocaleString("ko-KR")}대` : "정보 없음";
  elements.capacityNote.textContent = hasCapacity
    ? parking.capacitySource || "공식 데이터와 대조된 주차구획수입니다."
    : parking.isUserManaged
      ? "직접 등록한 정보로, 수용 가능 차량 수는 확인되지 않았습니다."
    : parking.isExample
      ? "예시 주차장 정보는 공식 데이터와 대조되지 않아 실제 수용 대수를 확인할 수 없습니다."
      : "장소 검색 결과에 주차구획수가 포함되어 있지 않습니다. 공식 데이터와 일치 여부를 확인한 뒤 표시할 수 있습니다.";

  elements.address.textContent = parking.address || "주소 정보 없음";
  elements.distance.textContent = Number.isFinite(parking.distance)
    ? `${parking.distance.toFixed(1)}km`
    : "정보 없음";
  elements.hours.textContent = parking.hours || "정보 없음";
  elements.fee.textContent = parking.fee || "정보 없음";

  if (parking.placeUrl) {
    elements.mapLink.href = parking.placeUrl;
    elements.mapLink.hidden = false;
  }
})();
