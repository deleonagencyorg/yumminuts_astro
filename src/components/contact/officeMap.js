const MAPS_CALLBACK = '__initGoogleMapsOffices';
let mapsLoader = null;

export function coordsFromEmbed(url) {
  if (!url) return null;
  const lngMatch = url.match(/!2d(-?\d+(?:\.\d+)?)/);
  const latMatch = url.match(/!3d(-?\d+(?:\.\d+)?)/);
  if (!lngMatch || !latMatch) return null;
  return { lat: Number(latMatch[1]), lng: Number(lngMatch[1]) };
}

function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  if (mapsLoader) return mapsLoader;

  mapsLoader = new Promise((resolve, reject) => {
    window[MAPS_CALLBACK] = () => {
      delete window[MAPS_CALLBACK];
      resolve();
    };
    const script = document.createElement('script');
    script.async = true;
    script.dataset.googleMapsOffices = 'true';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&callback=${MAPS_CALLBACK}`;
    script.onerror = () => {
      delete window[MAPS_CALLBACK];
      mapsLoader = null;
      reject(new Error('Google Maps no cargó'));
    };
    document.head.appendChild(script);
  });

  return mapsLoader;
}

export async function createOfficeMap(element, { apiKey, mapId, locations, pin, activeCode }) {
  await loadGoogleMaps(apiKey);
  const maps = window.google.maps;
  const { Map } = await maps.importLibrary('maps');
  const { AdvancedMarkerElement, PinElement } = await maps.importLibrary('marker');

  const entries = Object.entries(locations || {});
  const initial = locations?.[activeCode] || entries[0]?.[1] || null;
  const center = coordsFromEmbed(initial?.mapEmbed) || { lat: 14.094653, lng: -87.201019 };

  const map = new Map(element, {
    center,
    zoom: 15,
    mapId,
    gestureHandling: 'cooperative',
    clickableIcons: false,
  });

  const markerPin = new PinElement({
    background: pin.background,
    borderColor: pin.border,
    glyphColor: pin.glyph,
    scale: 1.15,
  });

  const marker = new AdvancedMarkerElement({
    map,
    position: center,
    title: initial?.name || '',
    content: markerPin.element,
  });

  return {
    show(code) {
      const location = locations?.[code];
      const position = coordsFromEmbed(location?.mapEmbed);
      if (!position) return;
      map.panTo(position);
      map.setZoom(15);
      marker.position = position;
      marker.title = location?.name || '';
    },
  };
}

export function mountOfficeMap(root) {
  const element = root.querySelector('[data-office-map]');
  if (!(element instanceof HTMLElement) || element.dataset.mapReady === 'true' || element.dataset.mapReady === 'pending') {
    return;
  }

  const apiKey = root.dataset.mapsKey || '';
  const mapId = root.dataset.mapsId || '';
  if (!apiKey || !mapId) return;

  let locations = {};
  try {
    locations = JSON.parse(root.dataset.contactLocations || '{}');
  } catch (error) {
    console.error('Ubicaciones de contacto inválidas', error);
    return;
  }

  element.dataset.mapReady = 'pending';
  const activeTab = root.querySelector('.country-tab');
  const activeCode = activeTab?.getAttribute('data-country-code') || '';
  const pin = {
    background: root.dataset.pinBackground || '#FD6600',
    border: root.dataset.pinBorder || '#FFFFFF',
    glyph: root.dataset.pinGlyph || '#FFFFFF',
  };

  let handle = null;
  let queuedCode = activeCode;

  window.showOfficeOnMap = (code) => {
    queuedCode = code;
    handle?.show(code);
  };

  createOfficeMap(element, { apiKey, mapId, locations, pin, activeCode })
    .then((nextHandle) => {
      handle = nextHandle;
      element.dataset.mapReady = 'true';
      if (queuedCode) nextHandle.show(queuedCode);
    })
    .catch((error) => {
      console.error(error);
      element.dataset.mapReady = 'error';
    });
}
