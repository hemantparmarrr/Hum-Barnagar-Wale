import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

const BARNAGAR_DEFAULT_CENTER = { lat: 23.0585, lng: 75.3792 };

export interface BusinessLocationSetupResult {
  mapUrl: string;
  lat?: number;
  lng?: number;
  resolvedAddress?: string;
}

interface BusinessLocationSetupModalProps {
  isOpen: boolean;
  initialMapUrl?: string;
  initialLat?: number;
  initialLng?: number;
  initialAddress?: string;
  businessName?: string;
  onClose: () => void;
  onSave: (result: BusinessLocationSetupResult) => void;
}

/**
 * Extracts latitude/longitude coordinates from common Google Maps URL formats
 * (e.g. ?q=23.0585,75.3792, ?query=23.0585,75.3792, /@23.0585,75.3792,17z, !3d23.05!4d75.37).
 */
export function extractCoordsFromMapUrl(urlStr?: string): { lat: number; lng: number } | null {
  const raw = String(urlStr || '').trim();
  if (!raw) return null;

  const patterns = [
    /[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/i,
    /@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/i,
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/i,
    /^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/,
  ];

  for (const regex of patterns) {
    const m = raw.match(regex);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export function buildCoordsGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function isQuotaError(err: unknown): boolean {
  const text = String(
    (err as { message?: string; status?: string; code?: string } | null)?.message ||
      (err as { status?: string } | null)?.status ||
      err ||
      ''
  ).toUpperCase();
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OVERQUOTA') ||
    text.includes('QUOTA') ||
    text.includes('429')
  );
}

interface MapCameraSyncProps {
  target: { lat: number; lng: number; zoom?: number; nonce: number } | null;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({ target }) => {
  const map = useMap();
  useEffect(() => {
    if (!map || !target) return;
    map.panTo({ lat: target.lat, lng: target.lng });
    if (typeof target.zoom === 'number') {
      map.setZoom(target.zoom);
    }
  }, [map, target]);
  return null;
};

interface PlacesAutocompleteSearchProps {
  onSelectLocation: (lat: number, lng: number, formattedAddress?: string) => void;
}

interface PlacePredictionLike {
  placeId?: string;
  text?: { text?: string };
  mainText?: { text?: string };
  secondaryText?: { text?: string };
  toPlace: () => {
    fetchFields: (opts: { fields: string[] }) => Promise<unknown>;
    displayName?: string;
    formattedAddress?: string;
    location?: { lat: (() => number) | number; lng: (() => number) | number } | null;
  };
}

interface AutocompleteSuggestionLike {
  placePrediction?: PlacePredictionLike;
}

/**
 * Modern Places API (New) Autocomplete using AutocompleteSuggestion.fetchAutocompleteSuggestions
 * paired with AutocompleteSessionToken and place.fetchFields().
 */
const PlacesAutocompleteSearch: React.FC<PlacesAutocompleteSearchProps> = ({
  onSelectLocation,
}) => {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<unknown>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestionLike[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        setIsSearching(true);
        setSearchError(null);
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib as any;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        const request = {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['in'],
          locationBias: {
            center: BARNAGAR_DEFAULT_CENTER,
            radius: 35000,
          },
        };
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (!cancelled) {
          setSuggestions(Array.isArray(res?.suggestions) ? res.suggestions : []);
        }
      } catch (err) {
        if (!cancelled) {
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSuggestions([]);
          setSearchError('स्थान खोजने में समस्या आई — कृपया मैप पर टैप करें या GPS चुनें।');
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query]);

  const handleSelectSuggestion = async (suggestion: AutocompleteSuggestionLike) => {
    if (!placesLib || !suggestion.placePrediction) return;
    try {
      setIsSearching(true);
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      const loc = place.location;
      if (loc) {
        const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
        const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const label =
            place.formattedAddress ||
            place.displayName ||
            suggestion.placePrediction.text?.text ||
            '';
          onSelectLocation(lat, lng, label);
          setQuery(suggestion.placePrediction.text?.text || label);
        }
      }
      resetSession();
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setSearchError('स्थान का विवरण लोड नहीं हो सका।');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="स्थान / बाज़ार / रोड / चौक खोजें (उदा. गांधी चौक बड़नगर)..."
          className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-indigo-200 bg-white focus:outline-none focus:border-indigo-600 font-medium text-slate-900"
        />
        {isSearching && (
          <Loader2 className="w-4 h-4 text-indigo-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
        {!isSearching && query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
            }}
            aria-label="खोज साफ़ करें"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {searchError && <p className="text-[11px] text-amber-700 mt-1">{searchError}</p>}

      {suggestions.length > 0 && (
        <ul className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-52 overflow-y-auto divide-y divide-slate-100">
          {suggestions.map((item, idx) => {
            const primaryText =
              item.placePrediction?.mainText?.text || item.placePrediction?.text?.text || '';
            const secondaryText = item.placePrediction?.secondaryText?.text || '';
            return (
              <li key={item.placePrediction?.placeId || idx}>
                <button
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  className="w-full text-left px-3 py-2.5 hover:bg-indigo-50 transition flex items-start gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{primaryText}</div>
                    {secondaryText && (
                      <div className="text-[11px] text-slate-500 truncate">{secondaryText}</div>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const BusinessLocationSetupModal: React.FC<BusinessLocationSetupModalProps> = ({
  isOpen,
  initialMapUrl,
  initialLat,
  initialLng,
  initialAddress,
  businessName,
  onClose,
  onSave,
}) => {
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || ''
  );
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [quotaReached, setQuotaReached] = useState(false);

  const [pinPos, setPinPos] = useState<{ lat: number; lng: number }>(BARNAGAR_DEFAULT_CENTER);
  const [hasUserSelectedPin, setHasUserSelectedPin] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    nonce: number;
  } | null>(null);

  const [customLinkInput, setCustomLinkInput] = useState('');
  const [resolvedAddress, setResolvedAddress] = useState('');
  const [applyAddressToForm, setApplyAddressToForm] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);

  // Sync initial modal state whenever opened
  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setResolvedAddress('');
    setApplyAddressToForm(false);

    const parsedFromUrl = extractCoordsFromMapUrl(initialMapUrl);
    const hasInitialCoords =
      typeof initialLat === 'number' &&
      typeof initialLng === 'number' &&
      Number.isFinite(initialLat) &&
      Number.isFinite(initialLng);

    if (hasInitialCoords) {
      const coords = { lat: initialLat!, lng: initialLng! };
      setPinPos(coords);
      setHasUserSelectedPin(true);
      setCameraTarget({ ...coords, zoom: 17, nonce: Date.now() });
    } else if (parsedFromUrl) {
      setPinPos(parsedFromUrl);
      setHasUserSelectedPin(true);
      setCameraTarget({ ...parsedFromUrl, zoom: 17, nonce: Date.now() });
    } else {
      setPinPos(BARNAGAR_DEFAULT_CENTER);
      setHasUserSelectedPin(false);
      setCameraTarget({ ...BARNAGAR_DEFAULT_CENTER, zoom: 15, nonce: Date.now() });
    }
    setCustomLinkInput(initialMapUrl || '');
    setShowLinkInput(Boolean(initialMapUrl && !parsedFromUrl && !hasInitialCoords));
  }, [isOpen, initialMapUrl, initialLat, initialLng]);

  // Fetch public Google Maps key from runtime server config if not baked into Vite env
  useEffect(() => {
    if (!isOpen || mapsApiKey) return;
    let cancelled = false;
    setLoadingConfig(true);
    fetch('/api/maps/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.apiKey) {
          setMapsApiKey(String(data.apiKey).trim());
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingConfig(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, mapsApiKey]);

  // Listen for global Maps quota events
  useEffect(() => {
    const onQuota = () => setQuotaReached(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Server-side reverse geocoding proxy (avoids CORS trap CF1 and legacy google.maps.Geocoder)
  const reverseGeocodeCoords = useCallback(async (lat: number, lng: number) => {
    setIsResolvingAddress(true);
    try {
      const res = await fetch(
        `/api/maps/reverse-geocode?lat=${encodeURIComponent(lat.toFixed(6))}&lng=${encodeURIComponent(lng.toFixed(6))}`
      );
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        return;
      }
      const data = await res.json().catch(() => null);
      if (data?.quotaExceeded || data?.status === 'OVER_QUERY_LIMIT' || data?.error?.status === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        return;
      }
      if (data?.success && data?.formattedAddress) {
        setResolvedAddress(String(data.formattedAddress));
        if (!initialAddress?.trim()) {
          setApplyAddressToForm(true);
        }
      }
    } catch {
      // Non-fatal: coordinates still save accurately
    } finally {
      setIsResolvingAddress(false);
    }
  }, [initialAddress]);

  const selectPinCoordinates = useCallback(
    (lat: number, lng: number, knownAddress?: string, zoomLevel?: number) => {
      const next = { lat, lng };
      setPinPos(next);
      setHasUserSelectedPin(true);
      setCustomLinkInput(buildCoordsGoogleMapsUrl(lat, lng));
      setErrorMessage(null);
      if (zoomLevel) {
        setCameraTarget({ lat, lng, zoom: zoomLevel, nonce: Date.now() });
      }
      if (knownAddress) {
        setResolvedAddress(knownAddress);
        if (!initialAddress?.trim()) {
          setApplyAddressToForm(true);
        }
      } else {
        void reverseGeocodeCoords(lat, lng);
      }
    },
    [initialAddress, reverseGeocodeCoords]
  );

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMessage('आपके डिवाइस/ब्राउज़र में GPS लोकेशन उपलब्ध नहीं है। कृपया मैप पर पिन चुनें।');
      return;
    }
    setIsLocatingGps(true);
    setErrorMessage(null);
    setStatusMessage('आपकी वर्तमान सटीक GPS लोकेशन ली जा रही है...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setStatusMessage('✅ वर्तमान GPS लोकेशन मिल गई! ज़रूरत हो तो पिन को थोड़ा खिसकाकर सटीक करें।');
        selectPinCoordinates(lat, lng, undefined, 18);
      },
      (err) => {
        setIsLocatingGps(false);
        setStatusMessage(null);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMessage(
            'लोकेशन की अनुमति बंद है। कृपया ब्राउज़र में Location Allow करें या नीचे मैप पर अपनी दुकान की जगह टैप करें।'
          );
        } else {
          setErrorMessage('GPS सिग्नल नहीं मिल पाया — कृपया मैप पर टैप करके या खोजकर लोकेशन सेट करें।');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleApplyPastedLink = () => {
    const raw = customLinkInput.trim();
    if (!raw) {
      setErrorMessage('कृपया Google Maps लिंक या अक्षांश,देशांतर (lat,lng) दर्ज करें।');
      return;
    }
    const extracted = extractCoordsFromMapUrl(raw);
    if (extracted) {
      setStatusMessage('✅ लिंक से सटीक लोकेशन पिन सेट हो गया!');
      selectPinCoordinates(extracted.lat, extracted.lng, undefined, 17);
      return;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        setErrorMessage(null);
        setStatusMessage('✅ आपका Google Maps लिंक स्वीकार कर लिया गया है — अब नीचे "यही लोकेशन सेव करें" दबाएं।');
        return;
      }
    } catch {
      // fall through
    }
    setErrorMessage('कृपया सही Google Maps लिंक (https://...) या lat,lng लिखें।');
  };

  const handleConfirmSave = () => {
    const trimmedLink = customLinkInput.trim();
    let finalUrl = '';
    let finalLat: number | undefined;
    let finalLng: number | undefined;

    if (hasUserSelectedPin) {
      finalLat = Number(pinPos.lat.toFixed(6));
      finalLng = Number(pinPos.lng.toFixed(6));
      finalUrl = buildCoordsGoogleMapsUrl(finalLat, finalLng);
    } else if (trimmedLink) {
      const extracted = extractCoordsFromMapUrl(trimmedLink);
      if (extracted) {
        finalLat = Number(extracted.lat.toFixed(6));
        finalLng = Number(extracted.lng.toFixed(6));
        finalUrl = buildCoordsGoogleMapsUrl(finalLat, finalLng);
      } else {
        try {
          const parsed = new URL(trimmedLink);
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            finalUrl = parsed.toString();
          }
        } catch {
          setErrorMessage('कृपया पहले मैप पर लोकेशन चुनें, GPS दबाएं या सही Google Maps लिंक दर्ज करें।');
          return;
        }
      }
    } else {
      // Save current map pin position so one click always works smoothly
      finalLat = Number(pinPos.lat.toFixed(6));
      finalLng = Number(pinPos.lng.toFixed(6));
      finalUrl = buildCoordsGoogleMapsUrl(finalLat, finalLng);
    }

    onSave({
      mapUrl: finalUrl,
      lat: finalLat,
      lng: finalLng,
      resolvedAddress: applyAddressToForm && resolvedAddress.trim() ? resolvedAddress.trim() : undefined,
    });
    onClose();
  };

  if (!isOpen) return null;

  const canRenderInteractiveMap = Boolean(mapsApiKey && !quotaReached);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="biz-location-setup-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-indigo-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#1e3a8a] via-indigo-800 to-blue-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3
              id="biz-location-setup-title"
              className="text-sm sm:text-base font-black flex items-center gap-2 truncate"
            >
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span>फर्म की लोकेशन सेटअप करें</span>
            </h3>
            <p className="text-[11px] text-blue-100 truncate">
              {businessName?.trim()
                ? `${businessName.trim()} — GPS, मैप पिन या खोज से सटीक स्थान चुनें`
                : 'GPS दबाएं, स्थान खोजें या मैप पर टैप करके अपनी दुकान का पिन सेट करें'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
          {/* Quick Action Row: 1-Tap GPS + Paste Google Maps Link Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleUseCurrentGps}
              disabled={isLocatingGps}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isLocatingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
              <span>
                {isLocatingGps ? 'वर्तमान लोकेशन ले रहे हैं...' : 'मेरी वर्तमान GPS लोकेशन लें'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowLinkInput((prev) => !prev)}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
                showLinkInput
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-900'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
              }`}
            >
              <Link2 className="w-4 h-4 text-indigo-600" />
              <span>{showLinkInput ? 'लिंक बॉक्स छुपाएं' : 'Google Maps लिंक पेस्ट करें'}</span>
            </button>
          </div>

          {statusMessage && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
              ⚠️ {errorMessage}
            </div>
          )}

          {/* Optional Paste Link / Manual Coords Section */}
          {(showLinkInput || !canRenderInteractiveMap) && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-[11px] font-extrabold text-slate-800">
                Google Maps लिंक या अक्षांश,देशांतर (Lat, Lng) पेस्ट करें:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customLinkInput}
                  onChange={(e) => setCustomLinkInput(e.target.value)}
                  placeholder="https://maps.google.com/... या 23.0585, 75.3792"
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />
                <button
                  type="button"
                  onClick={handleApplyPastedLink}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  सेट करें
                </button>
              </div>
            </div>
          )}

          {/* Interactive Google Maps Platform Picker */}
          {canRenderInteractiveMap ? (
            <APIProvider
              apiKey={mapsApiKey}
              libraries={['marker', 'places']}
              language="hi"
              region="IN"
            >
              <div className="space-y-2.5">
                <PlacesAutocompleteSearch
                  onSelectLocation={(lat, lng, addr) => {
                    setStatusMessage('✅ खोजा गया स्थान मैप पर पिन कर दिया गया है!');
                    selectPinCoordinates(lat, lng, addr, 17);
                  }}
                />

                <div className="relative rounded-2xl overflow-hidden border-2 border-indigo-200 shadow-inner bg-slate-100">
                  <div className="w-full h-[260px] sm:h-[310px]">
                    <GoogleMap
                      mapId="DEMO_MAP_ID"
                      defaultCenter={pinPos}
                      defaultZoom={hasUserSelectedPin ? 17 : 15}
                      gestureHandling="greedy"
                      streetViewControl={false}
                      fullscreenControl={false}
                      mapTypeControl={true}
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      onClick={(ev) => {
                        const latLng = ev.detail?.latLng;
                        if (latLng && typeof latLng.lat === 'number' && typeof latLng.lng === 'number') {
                          setStatusMessage('✅ मैप पर चुना गया पिन सेट हो गया!');
                          selectPinCoordinates(latLng.lat, latLng.lng);
                        }
                      }}
                    >
                      <MapCameraSync target={cameraTarget} />
                      <AdvancedMarker
                        position={pinPos}
                        draggable={true}
                        title={businessName?.trim() || 'फर्म की लोकेशन'}
                        onDragEnd={(ev) => {
                          const latLng = ev.latLng;
                          if (!latLng) return;
                          const lat = typeof latLng.lat === 'function' ? latLng.lat() : Number(latLng.lat);
                          const lng = typeof latLng.lng === 'function' ? latLng.lng() : Number(latLng.lng);
                          if (Number.isFinite(lat) && Number.isFinite(lng)) {
                            setStatusMessage('✅ पिन की नई जगह अपडेट हो गई!');
                            selectPinCoordinates(lat, lng);
                          }
                        }}
                      >
                        <Pin
                          background="#dc2626"
                          borderColor="#991b1b"
                          glyphColor="#ffffff"
                          scale={1.2}
                        />
                      </AdvancedMarker>
                    </GoogleMap>
                  </div>

                  {/* Subtle Bottom Instruction Pill */}
                  <div className="bg-indigo-950/90 text-white px-3 py-1.5 text-[11px] font-semibold flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>अपनी दुकान की जगह पर मैप टैप करें या लाल पिन को खींचें</span>
                    </span>
                  </div>
                </div>
              </div>
            </APIProvider>
          ) : (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-center space-y-2">
              {loadingConfig ? (
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-800 py-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>इंटरैक्टिव मैप लोड हो रहा है...</span>
                </div>
              ) : (
                <>
                  <MapPin className="w-7 h-7 text-indigo-600 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">
                    ऊपर "मेरी वर्तमान GPS लोकेशन लें" दबाकर या Google Maps लिंक पेस्ट करके तुरंत लोकेशन सेट करें।
                  </p>
                </>
              )}
            </div>
          )}

          {/* Live Selected Coordinates & Reverse-Geocoded Address Summary */}
          <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>चुनी गई लोकेशन (Coordinates):</span>
              </div>
              <a
                href={buildCoordsGoogleMapsUrl(pinPos.lat, pinPos.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
              >
                <span>Google Maps में जांचें</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="font-mono text-[11px] text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border border-indigo-100 flex items-center justify-between gap-2">
              <span>
                Lat: <strong>{pinPos.lat.toFixed(6)}</strong> , Lng:{' '}
                <strong>{pinPos.lng.toFixed(6)}</strong>
              </span>
              {hasUserSelectedPin && (
                <span className="text-emerald-700 font-sans font-bold text-[10px]">✓ पिन तैयार</span>
              )}
            </div>

            {(isResolvingAddress || resolvedAddress) && (
              <div className="pt-1 space-y-1.5">
                {isResolvingAddress ? (
                  <p className="text-[11px] text-indigo-700 flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>इस पिन का पता पहचाना जा रहा है...</span>
                  </p>
                ) : (
                  <>
                    <p className="text-[11px] text-slate-800 leading-snug">
                      <strong className="text-indigo-900">पहचाना गया पता:</strong> {resolvedAddress}
                    </p>
                    <label className="inline-flex items-center gap-2 text-[11px] font-bold text-indigo-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyAddressToForm}
                        onChange={(e) => setApplyAddressToForm(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-indigo-400 text-indigo-600"
                      />
                      <span>यह पता भी फर्म के पते वाले बॉक्स में भर दें</span>
                    </label>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
          >
            रद्द करें
          </button>
          <button
            type="button"
            onClick={handleConfirmSave}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-700 to-blue-700 hover:from-indigo-800 hover:to-blue-800 text-white font-black text-xs shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>यही लोकेशन सेट करें</span>
          </button>
        </div>
      </div>
    </div>
  );
};
