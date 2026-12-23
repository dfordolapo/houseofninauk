import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Check, ArrowRight, CreditCard, Building2, Edit3, Lock, Truck, 
  MapPin, Plus, Home, Briefcase, Gift, ChevronRight, ChevronDown, ChevronUp, AlertCircle, ArrowLeft,
  ShieldCheck, Sparkles, CheckCircle2, Zap, Search, ShoppingBag, Loader2
} from 'lucide-react';
import OrderSuccessReceipt from './OrderSuccessReceipt';
import { createOrderInDb } from '../lib/supabase';
import { getItemCustomizationSummary, getItemCustomizationText } from '../lib/orderOptions';
import { useScrollLock } from '../lib/scrollLock';
import AdminSelect from './AdminSelect';

/** Authentic Official Apple Pay Mark (100% Vector Math - Official Apple Guidelines) */
function ApplePayLogo({ height = 22, color = "#FFFFFF", className = "" }) {
  const width = Math.round(height * 2.27);
  return (
    <svg
      width={width}
      height={height}
      viewBox="13.5 19.5 93 41"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
      role="img"
      aria-label="Apple Pay"
    >
      {/* Apple Leaf */}
      <path d="M31.7358 25.6955C32.8058 24.3572 33.5319 22.5603 33.3404 20.724C31.7741 20.8019 29.8627 21.7573 28.7562 23.0967C27.7626 24.2436 26.8832 26.1158 27.1124 27.8751C28.8707 28.0276 30.6273 26.9962 31.7358 25.6955Z" fill={color} />
      {/* Apple Body with Bite */}
      <path d="M33.3204 28.2186C30.7671 28.0665 28.5961 29.6678 27.3767 29.6678C26.1567 29.6678 24.2894 28.2952 22.2698 28.3322C19.6412 28.3708 17.2022 29.8571 15.8682 32.2209C13.1246 36.9497 15.1442 43.9642 17.8122 47.8155C19.1079 49.7209 20.6694 51.8189 22.7269 51.7435C24.6709 51.6672 25.4328 50.4847 27.7958 50.4847C30.1571 50.4847 30.8435 51.7435 32.9013 51.7054C35.0353 51.6672 36.3695 49.799 37.6651 47.8918C39.1515 45.7198 39.7599 43.6225 39.7982 43.5073C39.7599 43.4692 35.6832 41.9053 35.6454 37.2158C35.6069 33.2892 38.8461 31.4215 38.9985 31.3057C37.1694 28.6003 34.3113 28.2952 33.3204 28.2186Z" fill={color} />
      {/* P */}
      <path d="M55.5533 22.9046C61.103 22.9046 64.9675 26.7301 64.9675 32.2997C64.9675 37.8892 61.0235 41.7345 55.4142 41.7345H49.2696V51.5062H44.8301V22.9046L55.5533 22.9046ZM49.2695 38.0081H54.3635C58.2288 38.0081 60.4286 35.9271 60.4286 32.3196C60.4286 28.7124 58.2288 26.6509 54.3834 26.6509H49.2695V38.0081Z" fill={color} />
      {/* a */}
      <path d="M66.1274 45.5799C66.1274 41.9326 68.9222 39.6929 73.8778 39.4154L79.5858 39.0786V37.4732C79.5858 35.1541 78.0198 33.7666 75.404 33.7666C72.9258 33.7666 71.3797 34.9556 71.0035 36.8191H66.9601C67.1979 33.0528 70.4086 30.278 75.5623 30.278C80.6165 30.278 83.8471 32.9538 83.8471 37.136V51.5062H79.7441V48.0772H79.6454C78.4365 50.3963 75.8001 51.8629 73.065 51.8629C68.9818 51.8629 66.1274 49.3258 66.1274 45.5799ZM79.5858 43.697V42.0518L74.452 42.3688C71.8951 42.5473 70.4484 43.6771 70.4484 45.461C70.4484 47.2842 71.9547 48.4736 74.254 48.4736C77.2468 48.4736 79.5858 46.4122 79.5858 43.697Z" fill={color} />
      {/* y */}
      <path d="M87.7206 59.177V55.7082C88.0372 55.7874 88.7506 55.7874 89.1077 55.7874C91.0896 55.7874 92.1601 54.9551 92.8139 52.8145C92.8139 52.7747 93.1908 51.5459 93.1908 51.5261L85.6592 30.6546H90.2967L95.5696 47.6214H95.6484L100.921 30.6546H105.44L97.6303 52.5962C95.8472 57.6508 93.7857 59.276 89.4648 59.276C89.1077 59.276 88.0372 59.2363 87.7206 59.177Z" fill={color} />
    </svg>
  );
}

/** Authentic Official Google Pay Mark (100% Vector Math - Official Google Brand Guidelines) */
function GooglePayLogo({ height = 20, color = "#3C4043", className = "" }) {
  const width = Math.round(height * 2.42);
  return (
    <svg
      width={width}
      height={height}
      viewBox="14 20.5 92 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
      role="img"
    >
      {/* 4-Color Google G */}
      <path d="M44.1722 36.8948C44.1722 35.8542 44.0842 34.8488 43.917 33.8896H29.9602V39.5832H37.955C37.6239 41.4215 36.5557 43.0445 34.9982 44.0756V47.7716H39.77C42.564 45.1976 44.1722 41.3916 44.1722 36.8948Z" fill="#4285F4" />
      <path d="M29.9603 51.34C33.9555 51.34 37.3171 50.031 39.7701 47.7738L34.9983 44.0756C33.6717 44.9688 31.9623 45.4902 29.9603 45.4902C26.1015 45.4902 22.8235 42.8898 21.6531 39.3874H16.7383V43.1956C19.2527 48.1909 24.3678 51.3425 29.9603 51.3422" fill="#34A853" />
      <path d="M21.6529 39.3874C21.0355 37.5518 21.0355 35.5646 21.6529 33.729V29.9208H16.7381C15.6991 31.9782 15.1587 34.2512 15.1606 36.556C15.1606 38.943 15.7327 41.198 16.7381 43.1934L21.6529 39.3852V39.3874Z" fill="#FABB05" />
      <path d="M29.96 27.6262C32.1424 27.6262 34.096 28.3742 35.636 29.8438V29.846L39.86 25.6264C37.2992 23.2416 33.9552 21.7764 29.9622 21.7764C24.3703 21.7757 19.2553 24.9264 16.7402 29.9208L21.655 33.729C22.8254 30.2266 26.1034 27.6262 29.9622 27.6262" fill="#E94235" />
      {/* Official "Pay" Typography in Pure Vector */}
      <path d="M57.5437 26.997V35.9796H63.0833C64.4033 35.9796 65.4945 35.5352 66.3569 34.6486C67.2435 33.7642 67.6879 32.7082 67.6879 31.4872C67.6879 30.2904 67.2435 29.2476 66.3569 28.3588C65.4945 27.4502 64.4033 26.9948 63.0833 26.9948H57.5437V26.997ZM57.5437 39.141V49.5602H54.2349V23.8356H63.0129C65.2415 23.8356 67.1335 24.577 68.6933 26.062C70.2773 27.547 71.0693 29.3554 71.0693 31.4872C71.0693 33.6674 70.2773 35.489 68.6933 36.9476C67.1599 38.4106 65.2635 39.1388 63.0107 39.1388H57.5437V39.141ZM74.4133 44.1724C74.4133 45.0348 74.7785 45.752 75.5111 46.3284C76.2415 46.9004 77.0995 47.1886 78.0807 47.1886C79.4733 47.1886 80.7119 46.6738 81.8031 45.6464C82.8965 44.6146 83.4399 43.4046 83.4399 42.0164C82.4081 41.2024 80.9693 40.7954 79.1235 40.7954C77.7815 40.7954 76.6595 41.121 75.7619 41.7678C74.8621 42.4146 74.4133 43.2132 74.4133 44.1724ZM78.6945 31.3794C81.1409 31.3794 83.0703 32.0328 84.4871 33.3374C85.8995 34.6442 86.6079 36.435 86.6079 38.7098V49.5602H83.4421V47.1182H83.2991C81.9307 49.129 80.1091 50.1366 77.8299 50.1366C75.8895 50.1366 74.2637 49.5602 72.9569 48.4118C71.6501 47.2612 70.9967 45.8246 70.9967 44.0998C70.9967 42.2782 71.6853 40.8306 73.0647 39.7526C74.4441 38.6746 76.2833 38.1356 78.5867 38.1356C80.5491 38.1356 82.1705 38.4942 83.4399 39.2136V38.4568C83.4399 37.3084 82.9845 36.3316 82.0737 35.5308C81.1961 34.7411 80.0531 34.3114 78.8727 34.3274C77.0247 34.3274 75.5639 35.104 74.4837 36.6638L71.5709 34.829C73.1769 32.53 75.5529 31.3794 78.6945 31.3794ZM104.771 31.9558L93.7271 57.3218H90.3105L94.4113 48.447L87.1469 31.9558H90.7439L95.9953 44.6036H96.0657L101.174 31.9536L104.771 31.9558Z" fill={color} />
    </svg>
  );
}

/** Authentic Klarna Badge */
function KlarnaBadge() {
  return (
    <span style={{
      fontSize: '11px',
      fontWeight: 800,
      padding: '3px 9px',
      borderRadius: '5px',
      background: '#FFB3C7',
      color: '#0A0A0A',
      letterSpacing: '0.02em',
      display: 'inline-flex',
      alignItems: 'center',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      whiteSpace: 'nowrap',
      flexShrink: 0
    }} className="payment-badge-klarna">
      Klarna.
    </span>
  );
}

/** Authentic Revolut Pay Badge */
function RevolutPayBadge() {
  return (
    <span style={{
      fontSize: '11px',
      fontWeight: 800,
      padding: '3px 8px',
      borderRadius: '5px',
      background: '#000000',
      color: '#FFFFFF',
      letterSpacing: '0.04em',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      whiteSpace: 'nowrap',
      flexShrink: 0
    }} className="payment-badge-revolut">
      <span style={{ color: '#0075FF', fontWeight: 900, whiteSpace: 'nowrap' }}>R</span><span style={{ whiteSpace: 'nowrap' }}>evolut</span> <span style={{ fontSize: '8.5px', backgroundColor: '#0075FF', color: '#FFFFFF', padding: '1px 4px', borderRadius: '3px', fontWeight: 700, whiteSpace: 'nowrap' }}>PAY</span>
    </span>
  );
}


/** Regional Method Badges */
function BancontactBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#003A70', color: '#FFCC00', letterSpacing: '0.02em', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      Bancontact
    </span>
  );
}

function IdealBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#CC0066', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      iDEAL
    </span>
  );
}

function BlikBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#E60000', color: '#FFFFFF', letterSpacing: '0.05em', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      BLIK
    </span>
  );
}

function MbWayBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#E30613', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      MB WAY
    </span>
  );
}

function EpsBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#E30613', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      eps
    </span>
  );
}

function SatispayBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#FD3743', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      satispay
    </span>
  );
}

function KakaoPayBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#FFEB00', color: '#3C1E1E', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      kakao pay
    </span>
  );
}

function NaverPayBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#03C75A', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      N Pay
    </span>
  );
}

function SamsungPayBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#0C2340', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      SAMSUNG pay
    </span>
  );
}

function PaycoBadge() {
  return (
    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: '#FA142B', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>
      PAYCO
    </span>
  );
}


/**
 * Official Store Delivery Destinations & Shipping Rates Configuration
 * Location determines courier availability, timeframes, pricing, and eligible payment methods.
 */
export const SUPPORTED_DESTINATIONS = [
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP',
    phonePrefix: '+44',
    phonePlaceholder: 'e.g. +44 7700 000000',
    postalCodeLabel: 'Postcode',
    postalCodePlaceholder: 'e.g. SW1A 1AA',
    postalCodeRequired: true,
    stateLabel: 'County (Optional)',
    statePlaceholder: 'e.g. Greater London',
    stateRequired: false,
    region: 'United Kingdom',
    isPopular: true,
    shippingOptions: [
      {
        id: 'standard',
        name: 'Standard UK Delivery',
        timeframe: '2–3 working days',
        priceGbp: 0,
        notes: 'Tracked delivery'
      },
      {
        id: 'express',
        name: 'Express UK Delivery',
        timeframe: 'Next working day',
        priceGbp: 8.99,
        notes: 'Priority tracked delivery'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut', 'klarna']
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'USD',
    phonePrefix: '+1',
    phonePlaceholder: 'e.g. +1 555 000 0000',
    postalCodeLabel: 'ZIP Code',
    postalCodePlaceholder: 'e.g. 10001',
    postalCodeRequired: true,
    stateLabel: 'State',
    statePlaceholder: 'e.g. New York',
    stateRequired: true,
    region: 'North America',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 10 working days',
        priceGbp: 16.00,
        notes: 'Transatlantic insured air freight • Fully tracked to your door'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 32.00,
        notes: 'Fast express courier • Priority customs clearance'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna']
  },
  {
    code: 'NG',
    name: 'Nigeria',
    flag: '🇳🇬',
    currency: 'NGN',
    phonePrefix: '+234',
    phonePlaceholder: 'e.g. +234 800 000 0000',
    postalCodeLabel: 'Postal Code (Optional)',
    postalCodePlaceholder: 'e.g. 100001',
    postalCodeRequired: false,
    stateLabel: 'State / Region',
    statePlaceholder: 'e.g. Lagos',
    stateRequired: true,
    region: 'West Africa',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 12 working days',
        priceGbp: 18.00,
        notes: 'Insured air parcel • Requires signature on arrival'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 34.00,
        notes: 'Direct express flight to Lagos & Abuja • Door-to-door concierge'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank']
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    currency: 'CAD',
    phonePrefix: '+1',
    phonePlaceholder: 'e.g. +1 416 000 0000',
    postalCodeLabel: 'Postal Code',
    postalCodePlaceholder: 'e.g. M5V 2T6',
    postalCodeRequired: true,
    stateLabel: 'Province',
    statePlaceholder: 'e.g. Ontario',
    stateRequired: true,
    region: 'North America',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 10 working days',
        priceGbp: 16.00,
        notes: 'Insured transatlantic air delivery • Tracked & signed'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 32.00,
        notes: 'Priority courier to Canadian provinces'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna']
  },
  {
    code: 'GH',
    name: 'Ghana',
    flag: '🇬🇭',
    currency: 'GHS',
    phonePrefix: '+233',
    phonePlaceholder: 'e.g. +233 24 000 0000',
    postalCodeLabel: 'Digital Address / Postcode (Optional)',
    postalCodePlaceholder: 'e.g. GA-183-9302',
    postalCodeRequired: false,
    stateLabel: 'Region',
    statePlaceholder: 'e.g. Greater Accra',
    stateRequired: true,
    region: 'West Africa',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 12 working days',
        priceGbp: 18.00,
        notes: 'Insured international air dispatch'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 34.00,
        notes: 'Express courier delivery to Accra & nationwide'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank']
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    currency: 'AED',
    phonePrefix: '+971',
    phonePlaceholder: 'e.g. +971 50 000 0000',
    postalCodeLabel: 'Makani / P.O. Box (Optional)',
    postalCodePlaceholder: 'e.g. 00000',
    postalCodeRequired: false,
    stateLabel: 'Emirate',
    statePlaceholder: 'e.g. Dubai',
    stateRequired: true,
    region: 'Middle East',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '6 – 9 working days',
        priceGbp: 18.00,
        notes: 'Insured international parcel to UAE'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2–5 working days',
        priceGbp: 34.00,
        notes: 'Direct priority air courier to residence or hotel'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank']
  },
  {
    code: 'FR',
    name: 'France',
    flag: '🇫🇷',
    currency: 'EUR',
    phonePrefix: '+33',
    phonePlaceholder: 'e.g. +33 6 00 00 00 00',
    postalCodeLabel: 'Code Postal',
    postalCodePlaceholder: 'e.g. 75008',
    postalCodeRequired: true,
    stateLabel: 'Région (Optionnel)',
    statePlaceholder: 'e.g. ?le-de-France',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European parcel with tracking'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Next-flight priority courier across Europe'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut']
  },
  {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    currency: 'EUR',
    phonePrefix: '+49',
    phonePlaceholder: 'e.g. +49 151 0000000',
    postalCodeLabel: 'Postleitzahl',
    postalCodePlaceholder: 'e.g. 10115',
    postalCodeRequired: true,
    stateLabel: 'Bundesland (Optional)',
    statePlaceholder: 'e.g. Berlin',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Priority courier to German destinations'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna', 'revolut', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna', 'revolut']
  },
  {
    code: 'IE',
    name: 'Ireland',
    flag: '🇮🇪',
    currency: 'EUR',
    phonePrefix: '+353',
    phonePlaceholder: 'e.g. +353 85 000 0000',
    postalCodeLabel: 'Eircode / Postcode',
    postalCodePlaceholder: 'e.g. D02 X285',
    postalCodeRequired: true,
    stateLabel: 'County',
    statePlaceholder: 'e.g. Dublin',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 12.00,
        notes: 'Fast tracked cross-Irish Sea delivery'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '1 – 2 working days',
        priceGbp: 22.00,
        notes: 'Express 24-48h courier delivery'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut']
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    currency: 'AUD',
    phonePrefix: '+61',
    phonePlaceholder: 'e.g. +61 400 000 000',
    postalCodeLabel: 'Postcode',
    postalCodePlaceholder: 'e.g. 2000',
    postalCodeRequired: true,
    stateLabel: 'State',
    statePlaceholder: 'e.g. NSW',
    stateRequired: true,
    region: 'Asia Pacific',
    isPopular: true,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 12 working days',
        priceGbp: 18.00,
        notes: 'Insured international air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 6 working days',
        priceGbp: 36.00,
        notes: 'Express courier directly to Australia'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna']
  },
  {
    code: 'NL',
    name: 'Netherlands',
    flag: '🇳🇱',
    currency: 'EUR',
    phonePrefix: '+31',
    phonePlaceholder: 'e.g. +31 6 00000000',
    postalCodeLabel: 'Postcode',
    postalCodePlaceholder: 'e.g. 1012 JS',
    postalCodeRequired: true,
    stateLabel: 'Provincie (Optioneel)',
    statePlaceholder: 'e.g. Noord-Holland',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Priority air courier'
      }
    ],
    eligiblePaymentMethods: ['ideal', 'card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['ideal', 'card', 'apple_pay', 'google_pay']
  },
  {
    code: 'BE',
    name: 'Belgium',
    flag: '🇧🇪',
    currency: 'EUR',
    phonePrefix: '+32',
    phonePlaceholder: 'e.g. +32 470 00 00 00',
    postalCodeLabel: 'Code Postal / Postcode',
    postalCodePlaceholder: 'e.g. 1000',
    postalCodeRequired: true,
    stateLabel: 'Province (Optionnel)',
    statePlaceholder: 'e.g. Brussels',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Priority express courier'
      }
    ],
    eligiblePaymentMethods: ['bancontact', 'card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['bancontact', 'card', 'apple_pay', 'google_pay']
  },
  {
    code: 'PL',
    name: 'Poland',
    flag: '🇵🇱',
    currency: 'PLN',
    phonePrefix: '+48',
    phonePlaceholder: 'e.g. +48 500 000 000',
    postalCodeLabel: 'Kod Pocztowy',
    postalCodePlaceholder: 'e.g. 00-001',
    postalCodeRequired: true,
    stateLabel: 'Województwo (Opcjonalnie)',
    statePlaceholder: 'e.g. Mazowieckie',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '5 – 8 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Express courier delivery'
      }
    ],
    eligiblePaymentMethods: ['blik', 'card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['blik', 'card', 'apple_pay', 'google_pay']
  },
  {
    code: 'PT',
    name: 'Portugal',
    flag: '🇵🇹',
    currency: 'EUR',
    phonePrefix: '+351',
    phonePlaceholder: 'e.g. +351 910 000 000',
    postalCodeLabel: 'Código Postal',
    postalCodePlaceholder: 'e.g. 1100-001',
    postalCodeRequired: true,
    stateLabel: 'Distrito (Opcional)',
    statePlaceholder: 'e.g. Lisboa',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '5 – 8 working days',
        priceGbp: 14.00,
        notes: 'Insured continental delivery'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Direct courier delivery'
      }
    ],
    eligiblePaymentMethods: ['mbway', 'card', 'apple_pay', 'google_pay', 'revolut', 'bank'],
    primaryPaymentMethods: ['mbway', 'card', 'apple_pay', 'google_pay']
  },
  {
    code: 'AT',
    name: 'Austria',
    flag: '🇦🇹',
    currency: 'EUR',
    phonePrefix: '+43',
    phonePlaceholder: 'e.g. +43 660 0000000',
    postalCodeLabel: 'Postleitzahl',
    postalCodePlaceholder: 'e.g. 1010',
    postalCodeRequired: true,
    stateLabel: 'Bundesland (Optional)',
    statePlaceholder: 'e.g. Wien',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Express courier delivery'
      }
    ],
    eligiblePaymentMethods: ['eps', 'card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['eps', 'card', 'apple_pay', 'google_pay']
  },
  {
    code: 'IT',
    name: 'Italy',
    flag: '🇮🇹',
    currency: 'EUR',
    phonePrefix: '+39',
    phonePlaceholder: 'e.g. +39 333 000 0000',
    postalCodeLabel: 'CAP',
    postalCodePlaceholder: 'e.g. 00100',
    postalCodeRequired: true,
    stateLabel: 'Provincia (Opzionale)',
    statePlaceholder: 'e.g. Lazio',
    stateRequired: false,
    region: 'Europe (EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Express courier delivery'
      }
    ],
    eligiblePaymentMethods: ['satispay', 'card', 'apple_pay', 'google_pay', 'revolut', 'klarna', 'bank'],
    primaryPaymentMethods: ['satispay', 'card', 'apple_pay', 'google_pay']
  },
  {
    code: 'KR',
    name: 'South Korea',
    flag: '🇰🇷',
    currency: 'KRW',
    phonePrefix: '+82',
    phonePlaceholder: 'e.g. +82 10 0000 0000',
    postalCodeLabel: 'Postal Code (우편번호)',
    postalCodePlaceholder: 'e.g. 04524',
    postalCodeRequired: true,
    stateLabel: 'City / Province (시/도)',
    statePlaceholder: 'e.g. Seoul',
    stateRequired: true,
    region: 'East Asia',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 12 working days',
        priceGbp: 18.00,
        notes: 'Insured air parcel to Korea'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 36.00,
        notes: 'Priority express courier'
      }
    ],
    eligiblePaymentMethods: ['kakao_pay', 'naver_pay', 'samsung_pay', 'payco', 'card', 'apple_pay', 'bank'],
    primaryPaymentMethods: ['kakao_pay', 'naver_pay', 'card', 'apple_pay']
  },
  {
    code: 'JP',
    name: 'Japan',
    flag: '🇯🇵',
    currency: 'JPY',
    phonePrefix: '+81',
    phonePlaceholder: 'e.g. +81 90 0000 0000',
    postalCodeLabel: 'Postal Code (〒)',
    postalCodePlaceholder: 'e.g. 100-0001',
    postalCodeRequired: true,
    stateLabel: 'Prefecture (都道府県)',
    statePlaceholder: 'e.g. Tokyo',
    stateRequired: true,
    region: 'East Asia',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '7 – 12 working days',
        priceGbp: 18.00,
        notes: 'Insured international parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 5 working days',
        priceGbp: 36.00,
        notes: 'Door-to-door express courier'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay']
  },
  {
    code: 'ZA',
    name: 'South Africa',
    flag: '🇿🇦',
    currency: 'ZAR',
    phonePrefix: '+27',
    phonePlaceholder: 'e.g. +27 82 000 0000',
    postalCodeLabel: 'Postal Code',
    postalCodePlaceholder: 'e.g. 2001',
    postalCodeRequired: true,
    stateLabel: 'Province',
    statePlaceholder: 'e.g. Gauteng',
    stateRequired: true,
    region: 'Southern Africa',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '8 – 14 working days',
        priceGbp: 18.00,
        notes: 'Insured international air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '3 – 6 working days',
        priceGbp: 36.00,
        notes: 'Priority courier to Johannesburg, Cape Town, etc.'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay']
  },
  {
    code: 'CH',
    name: 'Switzerland',
    flag: '🇨🇭',
    currency: 'CHF',
    phonePrefix: '+41',
    phonePlaceholder: 'e.g. +41 79 000 00 00',
    postalCodeLabel: 'PLZ / NPA',
    postalCodePlaceholder: 'e.g. 8001',
    postalCodeRequired: true,
    stateLabel: 'Kanton / Canton (Optionnel)',
    statePlaceholder: 'e.g. Zürich / Genève',
    stateRequired: false,
    region: 'Europe (Non-EU)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Express courier delivery'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut', 'bank'],
    primaryPaymentMethods: ['card', 'apple_pay', 'google_pay', 'revolut']
  },
  {
    code: 'SE',
    name: 'Sweden',
    flag: '🇸🇪',
    currency: 'SEK',
    phonePrefix: '+46',
    phonePlaceholder: 'e.g. +46 70 000 00 00',
    postalCodeLabel: 'Postnummer',
    postalCodePlaceholder: 'e.g. 111 22',
    postalCodeRequired: true,
    stateLabel: 'Län (Valfritt)',
    statePlaceholder: 'e.g. Stockholm',
    stateRequired: false,
    region: 'Europe (Nordics)',
    isPopular: false,
    shippingOptions: [
      {
        id: 'intl_standard',
        name: 'International Standard Delivery',
        timeframe: '4 – 7 working days',
        priceGbp: 14.00,
        notes: 'Insured European air parcel'
      },
      {
        id: 'intl_express',
        name: 'International Express Delivery',
        timeframe: '2 – 3 working days',
        priceGbp: 26.00,
        notes: 'Express courier delivery'
      }
    ],
    eligiblePaymentMethods: ['card', 'apple_pay', 'google_pay', 'klarna', 'revolut', 'bank'],
    primaryPaymentMethods: ['klarna', 'card', 'apple_pay', 'google_pay']
  }
];

export const DEFAULT_SAVED_ADDRESSES = [];

export const getAbbreviatedCountryName = (dest) => {
  if (!dest) return 'UK';
  const code = dest.code || dest;
  const abbreviations = {
    'GB': 'UK',
    'US': 'US',
    'AE': 'UAE',
    'KR': 'S. Korea',
    'EU': 'EU',
    'NL': 'Netherlands',
    'FR': 'France',
    'DE': 'Germany',
    'CA': 'Canada',
    'AU': 'Australia',
    'NG': 'Nigeria',
    'JP': 'Japan',
    'SA': 'Saudi',
    'CH': 'Switzerland',
    'SE': 'Sweden',
    'DK': 'Denmark',
    'NO': 'Norway',
    'PL': 'Poland',
    'ZA': 'S. Africa',
    'GH': 'Ghana',
    'KE': 'Kenya',
    'IT': 'Italy',
    'ES': 'Spain',
    'BE': 'Belgium',
    'AT': 'Austria',
    'IE': 'Ireland',
    'PT': 'Portugal'
  };
  return abbreviations[code] || dest.name || code;
};

/**
 * Stripe Accepted Global Currencies (Comprehensive list formatted for international luxury clients)
 */
export const STRIPE_SUPPORTED_CURRENCIES = [
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 1, country: 'United Kingdom' },
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1.28, country: 'United States' },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 1.17, country: 'European Union' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', rate: 1800, country: 'Nigeria' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rate: 1.74, country: 'Canada' },
  { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar', rate: 1.95, country: 'Australia' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham', rate: 4.70, country: 'United Arab Emirates' },
  { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal', rate: 4.80, country: 'Saudi Arabia' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', rate: 1.14, country: 'Switzerland' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 195, country: 'Japan' },
  { code: 'SGD', symbol: 'SG$', name: 'Singapore Dollar', rate: 1.71, country: 'Singapore' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', rate: 9.98, country: 'Hong Kong' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', rate: 2.15, country: 'New Zealand' },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', rate: 1720, country: 'South Korea' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', rate: 13.5, country: 'Sweden' },
  { code: 'DKK', symbol: 'kr', name: 'Danish Krone', rate: 8.75, country: 'Denmark' },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone', rate: 13.8, country: 'Norway' },
  { code: 'PLN', symbol: 'zł', name: 'Polish Złoty', rate: 5.10, country: 'Poland' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', rate: 23.5, country: 'South Africa' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 107, country: 'India' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', rate: 6.95, country: 'Brazil' },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', rate: 24.5, country: 'Mexico' },
  { code: 'QAR', symbol: 'QAR', name: 'Qatari Riyal', rate: 4.66, country: 'Qatar' },
  { code: 'KWD', symbol: 'KWD', name: 'Kuwaiti Dinar', rate: 0.39, country: 'Kuwait' },
  { code: 'ILS', symbol: '₪', name: 'Israeli Shekel', rate: 4.75, country: 'Israel' },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', rate: 43.5, country: 'Turkey' },
  { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', rate: 29.5, country: 'Czech Republic' },
  { code: 'HUF', symbol: 'Ft', name: 'Hungarian Forint', rate: 465, country: 'Hungary' },
  { code: 'RON', symbol: 'lei', name: 'Romanian Leu', rate: 5.82, country: 'Romania' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', rate: 5.65, country: 'Malaysia' },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', rate: 46.2, country: 'Thailand' },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', rate: 73.5, country: 'Philippines' },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', rate: 20200, country: 'Indonesia' },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Đồng', rate: 32000, country: 'Vietnam' },
  { code: 'GHS', symbol: 'GH₵', name: 'Ghanaian Cedi', rate: 19.8, country: 'Ghana' },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', rate: 165, country: 'Kenya' }
];

/**
 * ============================================================================
 * HOUSE OF NINA: 2-STEP LUXURY CHECKOUT WITH SAVED ADDRESSES & STICKY HEADER
 * ============================================================================
 * Step 1: Delivery & Shipping (Saved Addresses: Home, Work, Gift, + Custom)
 * Step 2: Payment Selection & Review (Stripe Card, Klarna, Direct Bank Wire)
 * Step 3: Digital Order Receipt
 */
export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems = [],
  checkoutData = {},
  onClearCart,
  onOpenCart,
  onOpenLegal,
  initialCountryCode
}) {
  const [checkoutStep, setCheckoutStep] = useState(1); // 1: Delivery, 2: Payment
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authStatus, setAuthStatus] = useState('');
  const [stepError, setStepError] = useState('');
  const [isMobileSummaryExpanded, setIsMobileSummaryExpanded] = useState(false);
  const [showReturnsModal, setShowReturnsModal] = useState(false);
  useScrollLock(isOpen);

  // Dedicated Field Validation & Form Error States
  const [fieldErrors, setFieldErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [hasAttemptedStep1, setHasAttemptedStep1] = useState(false);

  // Authoritative Stripe & Payment State Machine
  const [paymentState, setPaymentState] = useState('idle'); // 'idle' | 'processing' | 'requires_action' | 'declined' | 'failed' | 'cancelled' | 'network_error' | 'succeeded'
  const [paymentError, setPaymentError] = useState(null); // { code, title, message, actionableAdvice }
  const [threeDSChallenge, setThreeDSChallenge] = useState(null); // 3D Secure 2.0 Challenge data
  const [isRetryingShipping, setIsRetryingShipping] = useState(false);
  const [isPatientLoading, setIsPatientLoading] = useState(false);

  // Field Input DOM Refs for Accessible Autofocus
  const emailInputRef = React.useRef(null);
  const phoneInputRef = React.useRef(null);
  const fullNameInputRef = React.useRef(null);
  const addressInputRef = React.useRef(null);
  const cityInputRef = React.useRef(null);
  const stateInputRef = React.useRef(null);
  const postalCodeInputRef = React.useRef(null);

  // Saved addresses state with localStorage persistence (Default addresses restored)
  const [savedAddresses, setSavedAddresses] = useState(() => {
    try {
      const stored = localStorage.getItem('house_of_nina_saved_addresses');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_SAVED_ADDRESSES;
    } catch {
      return DEFAULT_SAVED_ADDRESSES;
    }
  });

  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [saveAsLabel, setSaveAsLabel] = useState('Home');
  const [showSaveAddressPrompt, setShowSaveAddressPrompt] = useState(false);

  // Location-First Destination Selection with session restoration
  const [selectedCountryCode, setSelectedCountryCode] = useState(() => {
    try {
      const saved = sessionStorage.getItem('house_of_nina_checkout_destination');
      if (saved && SUPPORTED_DESTINATIONS.some(d => d.code === saved)) {
        return saved;
      }
    } catch (e) {}
    if (initialCountryCode && SUPPORTED_DESTINATIONS.some(d => d.code === initialCountryCode)) {
      return initialCountryCode;
    }
    return 'GB'; // United Kingdom as default destination
  });

  const [hasChosenCountry, setHasChosenCountry] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem('house_of_nina_checkout_destination'));
    } catch (e) {
      return false;
    }
  });

  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [showMorePaymentOptions, setShowMorePaymentOptions] = useState(false);

  // Keep the detected visitor location in sync until the client chooses a destination manually
  useEffect(() => {
    if (hasChosenCountry || !initialCountryCode) return;
    const destination = SUPPORTED_DESTINATIONS.find(d => d.code === initialCountryCode);
    if (!destination) return;
    setSelectedCountryCode(destination.code);
    setFormData(prev => ({
      ...prev,
      countryCode: destination.phonePrefix,
      currency: destination.currency
    }));
  }, [initialCountryCode, hasChosenCountry]);

  // Sync selected destination to session storage
  useEffect(() => {
    try {
      if (selectedCountryCode) {
        sessionStorage.setItem('house_of_nina_checkout_destination', selectedCountryCode);
      } else {
        sessionStorage.removeItem('house_of_nina_checkout_destination');
      }
    } catch {}
  }, [selectedCountryCode]);

  const initialDestination = SUPPORTED_DESTINATIONS.find(d => d.code === selectedCountryCode) || SUPPORTED_DESTINATIONS[0];

  // Form State - Restores in-progress contact & delivery draft from sessionStorage (never stores card details)
  const [formData, setFormData] = useState(() => {
    const base = {
      email: "",
      phone: "",
      countryCode: initialDestination.phonePrefix,
      fullName: "",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      deliveryMethod: "standard",
      paymentMethod: "",
      currency: initialDestination.currency,
      cardName: "",
      cardNumber: "",
      cardExpiry: "",
      cardCvc: ""
    };
    try {
      const savedDraft = sessionStorage.getItem('hn_checkout_form_draft_v1');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          return {
            ...base,
            email: parsed.email || '',
            phone: parsed.phone || '',
            fullName: parsed.fullName || '',
            address: parsed.address || '',
            city: parsed.city || '',
            state: parsed.state || '',
            postalCode: parsed.postalCode || '',
            deliveryMethod: parsed.deliveryMethod || base.deliveryMethod
          };
        }
      }
    } catch {}
    return base;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('hn_checkout_form_draft_v1', JSON.stringify({
        email: formData.email || '',
        phone: formData.phone || '',
        fullName: formData.fullName || '',
        address: formData.address || '',
        city: formData.city || '',
        state: formData.state || '',
        postalCode: formData.postalCode || '',
        deliveryMethod: formData.deliveryMethod || 'standard'
      }));
    } catch {}
  }, [formData.email, formData.phone, formData.fullName, formData.address, formData.city, formData.state, formData.postalCode, formData.deliveryMethod]);



  // Auxiliary states
  const [applePayMode, setApplePayMode] = useState('ready');
  const [appleCardData, setAppleCardData] = useState({ number: '', expiry: '', cvc: '', name: '' });

  const [googlePayMode, setGooglePayMode] = useState('saved');
  const [gpayCardData, setGpayCardData] = useState({ number: '', expiry: '', cvc: '', name: '', zip: '' });

  const [klarnaMode, setKlarnaMode] = useState('new');
  const [klarnaData, setKlarnaData] = useState({
    phone: '',
    dob: '',
    cardNumber: '',
    cardExpiry: '',
    cardCvc: ''
  });

  const [bankWireData, setBankWireData] = useState({
    senderBank: '',
    accountHolder: '',
    referenceNote: ''
  });

  const [saveCardForFuture, setSaveCardForFuture] = useState(true);

  // Regional Payment States
  const [revolutMode, setRevolutMode] = useState('app');
  const [revolutData, setRevolutData] = useState({ phone: '', cardNumber: '', cardExpiry: '', cardCvc: '' });
  const [idealBank, setIdealBank] = useState('ing');
  const [blikCode, setBlikCode] = useState('');
  const [mbWayPhone, setMbWayPhone] = useState('');
  const [epsBank, setEpsBank] = useState('erste');
  const [satispayPhone, setSatispayPhone] = useState('');
  const [koreanWalletData, setKoreanWalletData] = useState({ phone: '', provider: 'kakao' });

  // UK Postcode Lookup State
  const [postcodeSearchQuery, setPostcodeSearchQuery] = useState('');
  const [isPostcodeLoading, setIsPostcodeLoading] = useState(false);
  const [postcodeLookupMessage, setPostcodeLookupMessage] = useState(null);



  // Unified Luxury Typography & Input Tokens
  const standardInputStyle = {
    width: '100%',
    height: '38px',
    padding: '8px 11px',
    borderRadius: '8px',
    border: '1px solid var(--color-border)',
    fontSize: '12px',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
    boxSizing: 'border-box',
    backgroundColor: '#FFFFFF',
    color: 'var(--color-deep-espresso)',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
  };

  const formLabelStyle = {
    display: 'block',
    fontSize: '11px',
    fontWeight: 600,
    color: '#4A3E39',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: '5px',
    fontFamily: 'var(--font-sans)'
  };

  const cardEyebrowStyle = {
    fontSize: '10.5px',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--color-gold-dark)',
    fontWeight: 700,
    display: 'block',
    marginBottom: '4px',
    fontFamily: 'var(--font-sans)'
  };

  const cardTitleStyle = {
    fontFamily: 'var(--font-display)',
    fontSize: '18px',
    fontWeight: 600,
    color: 'var(--color-deep-espresso)',
    margin: 0,
    lineHeight: 1.25
  };

  // Active Destination and Currency Resolution
  const currentDestination = SUPPORTED_DESTINATIONS.find(d => d.code === selectedCountryCode) || null;
  const currentCurrency = STRIPE_SUPPORTED_CURRENCIES.find(c => c.code === (formData.currency || (currentDestination?.currency || 'GBP'))) || STRIPE_SUPPORTED_CURRENCIES[0];
  const currencySymbol = currentCurrency.symbol;
  const rate = currentCurrency.rate;

  const rawSubtotal = cartItems.reduce((acc, item) => {
    const itemPrice = typeof item.price === 'number' ? item.price : 10;
    return acc + itemPrice * (item.quantity || 1);
  }, 0);

  const subtotal = rawSubtotal * rate;
  const rawDiscount = checkoutData.discountAmount || 0;
  const discount = rawDiscount * rate;

  // Real Shipping Rates based on selected destination & dynamic Admin synchronization
  const availableShippingOptions = (() => {
    if (selectedCountryCode === 'GB') {
      const isFreeEligible = true;
      return [
        {
          id: 'standard',
          name: 'Standard UK Delivery (Free)',
          timeframe: '2–3 working days',
          priceGbp: 0,
          notes: 'Complimentary UK delivery • Tracked'
        },
        {
          id: 'express',
          name: 'Express UK Delivery',
          timeframe: 'Next working day',
          priceGbp: 8.99,
          notes: 'Priority tracked delivery'
        }
      ];
    }
    return currentDestination?.shippingOptions || [];
  })();
  const selectedShippingOption = availableShippingOptions.find(o => o.id === formData.deliveryMethod) || availableShippingOptions[0] || null;

  const shippingCost = (selectedCountryCode && selectedShippingOption)
    ? (selectedShippingOption.priceGbp === 0 ? 0 : Math.round(selectedShippingOption.priceGbp * rate * 100) / 100)
    : 0;

  const total = Math.max(0, subtotal - discount + (selectedCountryCode ? shippingCost : 0));

  const formatPrice = (val) => {
    const decimals = ['JPY', 'KRW', 'VND', 'IDR', 'HUF'].includes(formData.currency) ? 0 : 2;
    return `${currencySymbol}${val.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  };



  const matchingSavedAddresses = savedAddresses.filter(a =>
    !selectedCountryCode || a.countryCode === selectedCountryCode
  );

  const activeSaved = savedAddresses.find(a => a.id === selectedAddressId);

  // Destination-Aware Field Validation with Strict Verification
  const validateField = (name, value, dest = currentDestination) => {
    const val = (value || '').trim();
    switch (name) {
      case 'email':
        if (!val) return 'Enter your contact email address.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'Enter a valid email (e.g. name@domain.com).';
        return '';
      case 'phone':
        if (!val) return 'Enter a mobile phone number for courier updates.';
        const digits = val.replace(/\D/g, '');
        if (digits.length < 7) return 'Enter a valid phone number with area code.';
        return '';
      case 'fullName':
        if (!val) return 'Enter your full name.';
        if (val.length < 2) return 'Enter your full name.';
        return '';
      case 'address':
        if (!val) return 'Enter your street address, house/suite number.';
        if (val.length < 4) return 'Enter your full street address.';
        return '';
      case 'city':
        if (!val) return 'Enter the delivery city or town.';
        if (val.length < 2) return 'Enter your city or town.';
        return '';
      case 'state':
        if (dest?.stateRequired && !val) return `Enter the ${(dest.stateLabel || 'state').toLowerCase()} for this destination.`;
        return '';
      case 'postalCode':
        if (dest?.postalCodeRequired) {
          if (!val) return `Enter the ${(dest.postalCodeLabel || 'postcode').toLowerCase()} for this delivery address.`;
          if (dest?.code === 'GB') {
            const ukRegex = /^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$/i;
            if (!ukRegex.test(val)) {
              return 'Enter a valid UK postcode (e.g. W1J 8AJ).';
            }
          } else if (dest?.code === 'US') {
            const usRegex = /^\d{5}(-\d{4})?$/;
            if (!usRegex.test(val)) {
              return 'Enter a valid 5-digit ZIP code (e.g. 90210).';
            }
          } else if (dest?.code === 'CA') {
            const caRegex = /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/;
            if (!caRegex.test(val)) {
              return 'Enter a valid postal code (e.g. M5V 2T6).';
            }
          } else if (val.length < 3) {
            return `Enter a valid ${(dest.postalCodeLabel || 'postcode').toLowerCase()}.`;
          }
        }
        return '';
      case 'deliveryMethod':
        if (!val) return 'Please select a delivery speed option.';
        return '';
      default:
        return '';
    }
  };

  // Address validation: required fields match selected destination requirements and validation rules
  const isContactAndAddressValid = Boolean(
    selectedCountryCode &&
    formData.email?.trim() &&
    !validateField('email', formData.email, currentDestination) &&
    formData.phone?.trim() &&
    !validateField('phone', formData.phone, currentDestination) &&
    formData.fullName?.trim() &&
    !validateField('fullName', formData.fullName, currentDestination) &&
    formData.address?.trim() &&
    !validateField('address', formData.address, currentDestination) &&
    formData.city?.trim() &&
    !validateField('city', formData.city, currentDestination) &&
    (!currentDestination?.postalCodeRequired || (formData.postalCode?.trim() && !validateField('postalCode', formData.postalCode, currentDestination))) &&
    (!currentDestination?.stateRequired || (formData.state?.trim() && !validateField('state', formData.state, currentDestination)))
  );

  const isDeliveryOptionSelected = Boolean(selectedCountryCode && formData.deliveryMethod && selectedShippingOption);

  const canProceedToPayment = Boolean(selectedCountryCode && isContactAndAddressValid && isDeliveryOptionSelected);

  // Dynamic Browser & Device Wallet Detection State
  const [deviceWallets, setDeviceWallets] = useState(() => {
    if (typeof window === 'undefined') return { applePay: false, googlePay: false };
    const ua = window.navigator?.userAgent || '';
    const isSafariOrApple = /Macintosh|iPhone|iPad|iPod/.test(ua) && !/Chrome|CriOS|Edg/.test(ua);
    const isChromeOrAndroid = /Chrome|Android|Edg/.test(ua);
    const hasNativeApplePay = Boolean(window.ApplePaySession && window.ApplePaySession.canMakePayments && window.ApplePaySession.canMakePayments());
    const hasPaymentRequest = Boolean(window.PaymentRequest);

    return {
      applePay: hasNativeApplePay || isSafariOrApple,
      googlePay: hasPaymentRequest || isChromeOrAndroid
    };
  });

  // Stripe Elements References & Status
  const stripeKey = import.meta.env?.VITE_STRIPE_PUBLISHABLE_KEY;
  const isStripeTestMode = Boolean(stripeKey && stripeKey.startsWith('pk_test_'));
  const stripeInstanceRef = useRef(null);
  const cardElementRef = useRef(null);
  const [stripeCardReady, setStripeCardReady] = useState(false);
  const [stripeCardError, setStripeCardError] = useState(null);

  // Stripe native wallet (Apple Pay / Google Pay) via Payment Request
  const paymentRequestRef = useRef(null);
  const latestCheckoutRef = useRef({ formData, cartItems, selectedShippingOption, selectedCountryCode });
  latestCheckoutRef.current = { formData, cartItems, selectedShippingOption, selectedCountryCode };

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    const stripe = (window.Stripe && stripeKey && !String(stripeKey).includes('your_publishable_key'))
      ? (stripeInstanceRef.current || (stripeInstanceRef.current = window.Stripe(stripeKey)))
      : null;
    if (!stripe) return () => { isMounted = false; };
    try {
      const pr = stripe.paymentRequest({
        country: selectedCountryCode || 'GB',
        currency: (formData.currency || 'GBP').toLowerCase(),
        total: { label: 'House of Nina Order', amount: Math.max(100, Math.round(total * 100)) },
        requestPayerName: true,
        requestPayerEmail: true
      });
      paymentRequestRef.current = pr;
      pr.canMakePayment().then(result => {
        if (!isMounted) return;
        setDeviceWallets(result ? { applePay: Boolean(result.applePay), googlePay: Boolean(result.googlePay) } : { applePay: false, googlePay: false });
      }).catch(() => {});
      pr.on('paymentmethod', async (ev) => {
        const snap = latestCheckoutRef.current;
        setIsSubmitting(true); setPaymentState('processing'); setPaymentError(null); setAuthStatus('Authorizing wallet payment...');
        try {
          const orderRef = `HN-${Math.floor(1000 + Math.random() * 9000)}`;
          const piResponse = await fetch('/api/create-payment-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cartItems: snap.cartItems,
              shippingOption: snap.selectedShippingOption || {},
              customer: {
                name: ev.payerName || snap.formData.fullName || '',
                email: ev.payerEmail || snap.formData.email || '',
                phone: ev.payerPhone || snap.formData.phone || '',
                address: {
                  line1: snap.formData.address || '',
                  city: snap.formData.city || '',
                  state: snap.formData.state || '',
                  postalCode: snap.formData.postalCode || '',
                  country: snap.selectedCountryCode || 'GB',
                  countryName: snap.currentDestination?.name || 'United Kingdom'
                }
              },
              orderReference: orderRef,
              currency: snap.formData.currency || 'GBP',
              discount: snap.discount || 0,
              promoCode: snap.checkoutData?.promoCode || '',
              selectedGift: snap.checkoutData?.selectedGift || '',
              orderNote: snap.checkoutData?.orderNote || '',
              deliveryMethod: snap.selectedShippingOption?.name || '',
              paymentMethodHint: ev.walletName === 'applePay' ? 'apple_pay' : 'google_pay'
            })
          });
          const piData = await piResponse.json();
          if (!piResponse.ok || !piData?.clientSecret) throw new Error('We could not start your payment. Please try again.');
          const { error, paymentIntent } = await stripe.confirmCardPayment(piData.clientSecret, { payment_method: ev.paymentMethod.id }, { handleActions: true });
          if (error) { ev.complete('fail'); setIsSubmitting(false); setPaymentState('declined'); setPaymentError({ code: error.code || 'wallet_declined', title: 'Payment declined', message: error.message || 'No charge was made.', actionableAdvice: 'Try again or use another payment method.' }); return; }
          if (paymentIntent?.status === 'succeeded') { ev.complete('success'); completeSuccessfulOrder(ev.paymentMethod?.card?.wallet?.type || 'apple_pay', paymentIntent.id, { orderNumber: orderRef }); return; }
          ev.complete('fail'); setIsSubmitting(false); setPaymentState(paymentIntent?.status === 'processing' ? 'processing' : 'failed'); setPaymentError({ code: paymentIntent?.status || 'not_confirmed', title: paymentIntent?.status === 'processing' ? 'Payment Still Processing' : 'Payment Did Not Go Through', message: paymentIntent?.status === 'processing' ? 'Your payment is still being confirmed.' : 'Your payment did not go through and no order was placed.', actionableAdvice: 'Please wait for confirmation or try another payment method.' });
        } catch (err) { try { ev.complete('fail'); } catch {} setIsSubmitting(false); setPaymentState('network_error'); setPaymentError({ code: 'wallet_error', title: 'Connection issue', message: 'No charge was made.', actionableAdvice: 'Please try again.' }); }
      });
    } catch (e) {}
    return () => { isMounted = false; paymentRequestRef.current = null; };
  }, [isOpen, selectedCountryCode, formData.currency, total, stripeKey]);

    // Handle Stripe return redirect (Klarna, Revolut Pay, iDEAL, Bancontact, EPS, etc.)
    const processedReturnRef = useRef(false);
    useEffect(() => {
      if (typeof window === 'undefined' || processedReturnRef.current) return;
      const params = new URLSearchParams(window.location.search);
      const clientSecret = params.get('payment_intent_client_secret');
      const paymentFlag = params.get('payment');
      const urlOrderRef = params.get('order') || '';
      const urlPiId = params.get('payment_intent') || (clientSecret ? clientSecret.split('_secret_')[0] : '');
      if (!clientSecret || !['stripe_return', 'klarna_return'].includes(paymentFlag)) return;

      processedReturnRef.current = true;
      setIsSubmitting(true);
      setPaymentState('processing');
      setAuthStatus('Confirming your payment with Stripe...');

      const reconcileStripeReturn = async () => {
        try {
          const cleanUrl = window.location.pathname + window.location.hash;
          window.history.replaceState(null, '', cleanUrl);
        } catch {}

        // 1. Verify payment directly with server-side Stripe API (authoritative payment method + billing/shipping details)
        let serverSync = null;
        let piStatus = '';
        let resolvedPiId = urlPiId;
        let retrieveErr = null;

        if (urlPiId) {
          try {
            const syncRes = await fetch(`/api/sync-stripe-order?payment_intent_id=${encodeURIComponent(urlPiId)}`);
            if (syncRes.ok) {
              const syncJson = await syncRes.json();
              if (syncJson?.ok) {
                serverSync = syncJson;
                piStatus = syncJson.status || '';
                resolvedPiId = syncJson.paymentIntentId || urlPiId;
              }
            }
          } catch (syncErr) {
            console.warn('[House of Nina] Server Stripe sync notice:', syncErr);
          }
        }

        // 2. Fallback to Stripe.js client retrieval if server sync didn't resolve status
        if (!piStatus && clientSecret) {
          const waitForStripe = async () => {
            for (let i = 0; i < 20; i += 1) {
              if (window.Stripe && stripeKey && !String(stripeKey).includes('your_publishable_key')) {
                return stripeInstanceRef.current || (stripeInstanceRef.current = window.Stripe(stripeKey));
              }
              await new Promise((r) => setTimeout(r, 150));
            }
            return null;
          };
          const stripe = await waitForStripe();
          if (stripe) {
            try {
              const { paymentIntent, error } = await stripe.retrievePaymentIntent(clientSecret);
              if (error) retrieveErr = error;
              if (paymentIntent) {
                piStatus = paymentIntent.status || '';
                resolvedPiId = paymentIntent.id || resolvedPiId;
              }
            } catch (e) {
              retrieveErr = e;
            }
          }
        }

        if (retrieveErr && !piStatus) {
          setIsSubmitting(false);
          setCheckoutStep(2);
          setPaymentState('declined');
          setPaymentError({
            code: retrieveErr.code || 'redirect_failed',
            title: 'Payment Not Completed',
            message: retrieveErr.message || 'Your payment did not go through and no order was placed.',
            actionableAdvice: 'Please try again or choose another payment method.'
          });
          return;
        }

        if (piStatus === 'succeeded') {
          // Guard against duplicate recording if the same payment_intent was already recorded
          try {
            if (resolvedPiId && sessionStorage.getItem(`hn_processed_pi_${resolvedPiId}`)) {
              const lastOrder = JSON.parse(
                sessionStorage.getItem('hn_confirmed_order') || localStorage.getItem('hn_last_confirmed_order') || 'null'
              );
              if (lastOrder) {
                setConfirmedOrder(lastOrder);
                setPaymentState('succeeded');
                setIsSubmitting(false);
                setIsConfirmed(true);
                return;
              }
            }
          } catch {}

          // Read full checkout snapshot persisted before redirect (both localStorage & sessionStorage)
          let pendingSnap = null;
          try {
            const rawV2 =
              localStorage.getItem('hn_pending_stripe_order_v2') ||
              sessionStorage.getItem('hn_pending_stripe_order_v2') ||
              sessionStorage.getItem('hn_pending_stripe_order');
            if (rawV2) {
              pendingSnap = JSON.parse(rawV2);
            }
            localStorage.removeItem('hn_pending_stripe_order_v2');
            sessionStorage.removeItem('hn_pending_stripe_order_v2');
            sessionStorage.removeItem('hn_pending_stripe_order');
          } catch {}

          const snapCustomer = pendingSnap?.customer || {};
          const stripeCustomer = serverSync?.customer || {};
          const mergedCustomer = {
            fullName: snapCustomer.fullName || stripeCustomer.fullName || '',
            email: snapCustomer.email || stripeCustomer.email || '',
            phone: snapCustomer.phone || stripeCustomer.phone || '',
            address: snapCustomer.address || stripeCustomer.address || '',
            city: snapCustomer.city || stripeCustomer.city || '',
            state: snapCustomer.state || stripeCustomer.state || '',
            postalCode: snapCustomer.postalCode || stripeCustomer.postalCode || '',
            country: snapCustomer.country || stripeCustomer.country || 'United Kingdom',
            countryCode: snapCustomer.countryCode || stripeCustomer.countryCode || 'GB'
          };

          const resolvedMethod =
            serverSync?.paymentMethodKey ||
            pendingSnap?.method ||
            (paymentFlag === 'klarna_return' ? 'klarna' : 'card');

          const resolvedOrderRef =
            pendingSnap?.orderRef ||
            serverSync?.orderReference ||
            urlOrderRef ||
            `HN-${Math.floor(1000 + Math.random() * 9000)}`;

          const mergedSnapshot = {
            ...(pendingSnap || {}),
            orderRef: resolvedOrderRef,
            customer: mergedCustomer,
            items: Array.isArray(pendingSnap?.items) && pendingSnap.items.length > 0 ? pendingSnap.items : undefined,
            deliveryMethod: pendingSnap?.deliveryMethod || serverSync?.deliveryMethod || undefined,
            subtotal: typeof pendingSnap?.subtotal === 'number' ? pendingSnap.subtotal : (serverSync?.subtotal ?? undefined),
            shippingCost: typeof pendingSnap?.shippingCost === 'number' ? pendingSnap.shippingCost : (serverSync?.shippingCost ?? undefined),
            discount: typeof pendingSnap?.discount === 'number' ? pendingSnap.discount : (serverSync?.discount ?? undefined),
            total: typeof pendingSnap?.total === 'number' ? pendingSnap.total : (serverSync?.amount ?? undefined),
            promoCode: pendingSnap?.promoCode || serverSync?.promoCode || null,
            selectedGift: pendingSnap?.selectedGift || serverSync?.selectedGift || null,
            orderNote: pendingSnap?.orderNote || serverSync?.orderNote || null
          };

          try {
            if (resolvedPiId) sessionStorage.setItem(`hn_processed_pi_${resolvedPiId}`, '1');
          } catch {}

          completeSuccessfulOrder(resolvedMethod, resolvedPiId, {
            orderNumber: resolvedOrderRef,
            paymentLabelOverride: serverSync?.paymentMethodLabel || null,
            restoredSnapshot: mergedSnapshot
          });
        } else if (piStatus === 'processing') {
          setIsSubmitting(false);
          setCheckoutStep(2);
          setPaymentState('processing');
          setPaymentError({
            code: 'payment_processing',
            title: 'Payment Still Processing',
            message: 'Your bank is still confirming this payment, so your order is not confirmed yet.',
            actionableAdvice: 'Please wait a moment for confirmation before trying again.'
          });
        } else {
          setIsSubmitting(false);
          setCheckoutStep(2);
          setPaymentState('declined');
          setPaymentError({
            code: piStatus || 'payment_cancelled',
            title: 'Payment Cancelled',
            message: 'Your payment was cancelled or declined, so no order was placed.',
            actionableAdvice: 'Please try again or choose another payment method.'
          });
        }
      };

      reconcileStripeReturn().catch(() => {
        setIsSubmitting(false);
      });
    }, [stripeKey]);

  // Mount Stripe Elements Card Field (Auto-retries if Stripe.js is still loading)
  useEffect(() => {
    if (!isOpen || formData.paymentMethod !== 'card') {
      if (cardElementRef.current) {
        try {
          cardElementRef.current.destroy();
        } catch (e) {}
        cardElementRef.current = null;
        setStripeCardReady(false);
      }
      return;
    }

    let isMounted = true;
    let retryCount = 0;
    const maxRetries = 25; // Try up to 2.5 seconds

    const mountCardField = () => {
      if (!isMounted) return;

      const container = document.getElementById('stripe-card-element-mount');
      if (!container) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(mountCardField, 100);
        }
        return;
      }

      if (!window.Stripe) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(mountCardField, 100);
        }
        return;
      }

      if (!stripeKey || stripeKey.includes('your_publishable_key')) return;

      try {
        if (cardElementRef.current) {
          try {
            cardElementRef.current.destroy();
          } catch (e) {}
          cardElementRef.current = null;
        }

        container.innerHTML = '';

        if (!stripeInstanceRef.current) {
          stripeInstanceRef.current = window.Stripe(stripeKey);
        }
        const stripe = stripeInstanceRef.current;
        const elements = stripe.elements();

        const card = elements.create('card', {
          hidePostalCode: false,
          style: {
            base: {
              color: '#1C1614',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              fontSize: '14.5px',
              fontSmoothing: 'antialiased',
              '::placeholder': {
                color: '#8C8074',
              },
              iconColor: '#8C8074'
            },
            invalid: {
              color: '#EB001B',
              iconColor: '#EB001B'
            }
          }
        });

        card.mount('#stripe-card-element-mount');
        cardElementRef.current = card;

        card.on('ready', () => {
          if (isMounted) {
            setStripeCardReady(true);
            setStripeCardError(null);
          }
        });

        card.on('change', (event) => {
          if (isMounted) {
            setStripeCardError(event.error ? event.error.message : null);
          }
        });
      } catch (err) {
        console.warn('[House of Nina] Stripe Elements mounting notice:', err);
      }
    };

    const timer = setTimeout(mountCardField, 50);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, formData.paymentMethod, stripeKey]);

  // Comprehensive Stripe & Transaction Payment Method Eligibility Evaluator
  const isMethodEligible = (m) => {
    if (!currentDestination) return false;
    const countryCode = currentDestination.code;
    const curr = formData.currency || currentDestination.currency || 'GBP';

    switch (m) {
      case 'card':
        // Global credit and debit cards
        return true;

      case 'apple_pay':
        // Prominently enabled for UK and all Apple Pay supported destinations
        return ['GB', 'US', 'CA', 'AU', 'FR', 'DE', 'IE', 'NL', 'IT', 'ES', 'CH', 'SE', 'DK', 'NO', 'AE'].includes(countryCode) || Boolean(deviceWallets.applePay);

      case 'google_pay':
        // Prominently enabled for UK and all Google Pay supported destinations
        return ['GB', 'US', 'CA', 'AU', 'FR', 'DE', 'IE', 'NL', 'IT', 'ES', 'CH', 'SE', 'DK', 'NO', 'AE'].includes(countryCode) || Boolean(deviceWallets.googlePay);

      case 'klarna': {
        // Stripe Klarna requirements: Supported countries, currencies, and destination settings
        const klarnaCountries = ['GB', 'US', 'DE', 'FR', 'IE', 'NL', 'BE', 'AT', 'SE', 'IT', 'ES', 'PL', 'PT', 'AU', 'CA', 'CH', 'DK', 'NO', 'FI'];
        const klarnaCurrencies = ['GBP', 'EUR', 'USD', 'CAD', 'AUD', 'SEK', 'PLN', 'CHF', 'DKK', 'NOK'];
        const isCountryEligible = klarnaCountries.includes(countryCode);
        const isCurrencyEligible = klarnaCurrencies.includes(curr);
        // Accepting any amount for testing as requested by user
        const isAmountEligible = total > 0;
        return isCountryEligible && isCurrencyEligible && isAmountEligible && (currentDestination.eligiblePaymentMethods || []).includes('klarna');
      }

      case 'ideal':
        // Netherlands only, EUR only
        return countryCode === 'NL' && curr === 'EUR';

      case 'bancontact':
        // Belgium only, EUR only
        return countryCode === 'BE' && curr === 'EUR';

      case 'blik':
        // Poland only, PLN or EUR
        return countryCode === 'PL' && ['PLN', 'EUR'].includes(curr);

      case 'mbway':
        // Portugal only, EUR only
        return countryCode === 'PT' && curr === 'EUR';

      case 'eps':
        // Austria only, EUR only
        return countryCode === 'AT' && curr === 'EUR';

      case 'satispay':
        // Italy only, EUR only
        return countryCode === 'IT' && curr === 'EUR';

      case 'revolut':
        // UK & EEA destinations with GBP or EUR
        return ['GB', 'FR', 'DE', 'IE', 'IT', 'ES', 'NL', 'BE', 'AT', 'PT', 'PL', 'SE', 'CH'].includes(countryCode) && ['GBP', 'EUR'].includes(curr);

      case 'kakao_pay':
      case 'naver_pay':
      case 'samsung_pay':
      case 'payco':
        // South Korea only with KRW or USD
        return countryCode === 'KR' && ['KRW', 'USD'].includes(curr);

      case 'bank':
        // Direct Studio Bank Wire available globally for couture orders
        return true;

      default:
        return (currentDestination.eligiblePaymentMethods || []).includes(m);
    }
  };

  // Master candidate methods for standard selection (Apple Pay and Google Pay reserved for Express Checkout)
  const ALL_CANDIDATE_METHODS = [
    'klarna',
    'card',
    'ideal',
    'bancontact',
    'blik',
    'mbway',
    'eps',
    'satispay',
    'revolut',
    'kakao_pay',
    'naver_pay',
    'samsung_pay',
    'payco',
    'bank'
  ];

  // All genuinely eligible standard methods for current transaction
  const allEligibleMethods = React.useMemo(() => {
    if (!currentDestination) return [];
    return ALL_CANDIDATE_METHODS.filter(m => isMethodEligible(m));
  }, [currentDestination, formData.currency, total, deviceWallets]);

  // Initial recommended list: short & relevant (3 to 4 methods maximum)
  const initialMethods = React.useMemo(() => {
    if (!currentDestination || allEligibleMethods.length === 0) return [];
    const list = [];

    // 1. Klarna comes first where applicable
    if (allEligibleMethods.includes('klarna')) {
      list.push('klarna');
    }

    // 2. Credit or debit card (Global primary)
    if (allEligibleMethods.includes('card') && !list.includes('card')) {
      list.push('card');
    }

    // 3. Domestic dominant standard if applicable
    const dominantLocalMap = {
      NL: 'ideal',
      BE: 'bancontact',
      PL: 'blik',
      PT: 'mbway',
      AT: 'eps',
      IT: 'satispay',
      KR: 'kakao_pay'
    };
    const localDominant = dominantLocalMap[currentDestination.code];
    if (localDominant && allEligibleMethods.includes(localDominant) && !list.includes(localDominant)) {
      list.push(localDominant);
    }

    // 4. Studio Bank Wire or Revolut
    if (allEligibleMethods.includes('revolut') && !list.includes('revolut')) {
      list.push('revolut');
    } else if (allEligibleMethods.includes('bank') && !list.includes('bank')) {
      list.push('bank');
    }

    return list.slice(0, 4);
  }, [currentDestination, allEligibleMethods, deviceWallets]);

  // Remaining eligible methods: strictly exclude initialMethods (zero duplicates)
  const remainingMethods = React.useMemo(() => {
    return allEligibleMethods.filter(m => !initialMethods.includes(m));
  }, [allEligibleMethods, initialMethods]);

  // Guard: if current selected payment method becomes ineligible on destination or currency change, adapt gracefully
  useEffect(() => {
    if (formData.paymentMethod && allEligibleMethods.length > 0 && !allEligibleMethods.includes(formData.paymentMethod)) {
      setFormData(prev => ({ ...prev, paymentMethod: initialMethods[0] || 'card' }));
    }
  }, [selectedCountryCode, formData.currency, allEligibleMethods, initialMethods]);

  const getPaymentButtonLabel = (method) => {
    if (!method) return 'Select Payment Method';
    switch (method) {
      case 'apple_pay':
        return 'Pay with Apple Pay';
      case 'google_pay':
        return 'Pay with Google Pay';
      case 'revolut':
        return 'Pay with Revolut Pay';
      case 'klarna':
        return 'Pay with Klarna';
      case 'bancontact':
        return 'Pay with Bancontact';
      case 'ideal':
        return 'Proceed with iDEAL';
      case 'blik':
        return 'Confirm BLIK Payment';
      case 'mbway':
        return 'Authorize with MB WAY';
      case 'eps':
        return 'Proceed to Bank via EPS';
      case 'satispay':
        return 'Authorize Satispay';
      case 'kakao_pay':
        return 'Pay with Kakao Pay';
      case 'naver_pay':
        return 'Pay with Naver Pay';
      case 'samsung_pay':
        return 'Pay with Samsung Pay';
      case 'payco':
        return 'Pay with PAYCO';
      case 'bank':
        return 'Confirm Bank Wire Booking';
      case 'card':
        return 'Pay with Card';
      default:
        return 'Select Payment Method';
    }
  };


  const handleChange = (field, val) => {
    setFormData(prev => ({
      ...prev,
      [field]: val
    }));
    setTouchedFields(prev => ({ ...prev, [field]: true }));

    // Live validation feedback: clear error once valid
    const err = validateField(field, val, currentDestination);
    setFieldErrors(prev => {
      const next = { ...prev };
      if (!err) delete next[field];
      else next[field] = err;
      return next;
    });

    if (stepError) setStepError('');
    if (paymentError) setPaymentError(null);
    if (paymentState !== 'idle' && paymentState !== 'succeeded') setPaymentState('idle');
  };

  const handleTogglePaymentMethod = (method) => {
    if (formData.paymentMethod === method) {
      handleChange('paymentMethod', '');
    } else {
      handleChange('paymentMethod', method);
    }
  };

  // Destination Selection & Invalidation Handler
  const handleSelectCountry = (countryCode) => {
    if (selectedCountryCode === countryCode) {
      setIsCountryDropdownOpen(false);
      return;
    }
    const newDest = SUPPORTED_DESTINATIONS.find(d => d.code === countryCode);
    if (!newDest) return;

    setSelectedCountryCode(countryCode);
    setHasChosenCountry(true);
    setIsCountryDropdownOpen(false);
    setStepError('');

    const prevDest = SUPPORTED_DESTINATIONS.find(d => d.code === selectedCountryCode);

    // 1. Re-align currency if user was using previous destination's currency
    if (!prevDest || formData.currency === prevDest.currency) {
      handleChange('currency', newDest.currency);
    }

    // 2. Re-evaluate dependent fields
    setFormData(prev => {
      let updatedPhone = prev.phone;
      if (!updatedPhone || (prevDest && updatedPhone.startsWith(prevDest.phonePrefix))) {
        updatedPhone = newDest.phonePrefix + ' ';
      }

      // Re-evaluate delivery option
      const defaultDelivery = newDest.shippingOptions[0]?.id || 'standard';

      // Invalidate payment method if it cannot actually be used for the new destination
      let updatedPayment = prev.paymentMethod;
      if (updatedPayment && !newDest.eligiblePaymentMethods.includes(updatedPayment)) {
        updatedPayment = ''; // Cleared!
      }

      // Invalidate saved address if it was from a different country
      const activeSaved = savedAddresses.find(a => a.id === selectedAddressId);
      let updatedAddressId = selectedAddressId;
      let updatedCity = prev.city;
      let updatedPostal = prev.postalCode;
      let updatedState = prev.state;
      let updatedAddress = prev.address;
      if (activeSaved && activeSaved.countryCode && activeSaved.countryCode !== countryCode) {
        updatedAddressId = null;
        updatedCity = '';
        updatedPostal = '';
        updatedState = '';
        updatedAddress = '';
      }

      return {
        ...prev,
        phone: updatedPhone,
        countryCode: newDest.phonePrefix,
        currency: newDest.currency || 'GBP',
        deliveryMethod: defaultDelivery,
        paymentMethod: updatedPayment,
        city: updatedCity,
        postalCode: updatedPostal,
        state: updatedState,
        address: updatedAddress
      };
    });

    // If client was on Step 2 (payment), return to Step 1 so they confirm address & shipping
    if (checkoutStep === 2) {
      setCheckoutStep(1);
    }
  };

  const handleSelectSavedAddress = (addr) => {
    if (selectedAddressId === addr.id) {
      setSelectedAddressId(null);
      setIsEditingAddress(false);
      setShowSaveAddressPrompt(false);
      setFormData(prev => ({
        ...prev,
        fullName: '',
        address: '',
        city: '',
        state: '',
        postalCode: ''
      }));
      return;
    }
    setSelectedAddressId(addr.id);
    setIsEditingAddress(false);
    setShowSaveAddressPrompt(false);
    setFormData(prev => ({
      ...prev,
      fullName: addr.fullName,
      address: addr.address,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      phone: addr.phone || prev.phone
    }));
    if (stepError) setStepError('');
  };

  const handleSelectNewAddress = () => {
    setSelectedAddressId('new');
    setIsEditingAddress(true);
    setShowSaveAddressPrompt(true);
    setFormData(prev => ({
      ...prev,
      fullName: '',
      address: '',
      city: '',
      state: '',
      postalCode: ''
    }));
    if (stepError) setStepError('');
  };

  const handleSaveAddressToBook = () => {
    if (!formData.address || !formData.city) return;
    const newId = `addr_${Date.now()}`;
    const newEntry = {
      id: newId,
      label: saveAsLabel || 'Other',
      fullName: formData.fullName || 'Client',
      address: formData.address,
      city: formData.city,
      state: formData.state,
      postalCode: formData.postalCode,
      phone: formData.phone,
      countryCode: selectedCountryCode || 'GB',
      country: currentDestination?.name || 'United Kingdom'
    };
    const updated = [...savedAddresses, newEntry];
    setSavedAddresses(updated);
    setSelectedAddressId(newId);
    setShowSaveAddressPrompt(false);
    setIsEditingAddress(false);
    try {
      localStorage.setItem('house_of_nina_saved_addresses', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Instant UK Postcode Lookup (Free, zero API key, postcodes.io)
  const handleUkPostcodeLookup = async (overridePostcode) => {
    const rawPc = (overridePostcode || postcodeSearchQuery || formData.postalCode || '').trim().toUpperCase();
    if (!rawPc) {
      setPostcodeLookupMessage({ type: 'error', text: 'Enter a UK postcode (e.g. SW1A 1AA).' });
      return;
    }

    setIsPostcodeLoading(true);
    setPostcodeLookupMessage(null);

    try {
      const sanitized = encodeURIComponent(rawPc.replace(/\s+/g, ''));
      const response = await fetch(`https://api.postcodes.io/postcodes/${sanitized}`);
      const data = await response.json();

      if (response.ok && data.status === 200 && data.result) {
        const res = data.result;
        const resolvedCity = res.parish || res.admin_district || res.admin_ward || 'London';
        const resolvedState = res.admin_county || res.region || res.country || 'England';
        const formattedPc = res.postcode || rawPc;

        setFormData(prev => ({
          ...prev,
          postalCode: formattedPc,
          city: resolvedCity,
          state: resolvedState
        }));

        // Clear errors for resolved fields
        setFieldErrors(prev => {
          const next = { ...prev };
          delete next.postalCode;
          delete next.city;
          delete next.state;
          return next;
        });

        setPostcodeLookupMessage({
          type: 'success',
          text: `Found: ${resolvedCity}, ${resolvedState}. Please enter your house / flat number.`
        });

        // Focus address field so user can enter house/flat number
        setTimeout(() => {
          if (addressInputRef.current) addressInputRef.current.focus();
        }, 100);
      } else {
        setPostcodeLookupMessage({
          type: 'error',
          text: 'Postcode not found. You can enter your street address and town manually below.'
        });
      }
    } catch (err) {
      setPostcodeLookupMessage({
        type: 'error',
        text: 'Address lookup is unavailable. Enter your address below.'
      });
    } finally {
      setIsPostcodeLoading(false);
    }
  };

  const handleProceedToPayment = () => {
    setHasAttemptedStep1(true);

    // Mark all required fields as touched
    setTouchedFields({
      email: true,
      phone: true,
      fullName: true,
      address: true,
      city: true,
      state: true,
      postalCode: true,
      deliveryMethod: true
    });

    const errors = {};
    ['email', 'phone', 'fullName', 'address', 'city', 'state', 'postalCode', 'deliveryMethod'].forEach(f => {
      const err = validateField(f, formData[f], currentDestination);
      if (err) errors[f] = err;
    });

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      // Focus first invalid field
      if (errors.email && emailInputRef.current) emailInputRef.current.focus();
      else if (errors.phone && phoneInputRef.current) phoneInputRef.current.focus();
      else if (errors.fullName && fullNameInputRef.current) fullNameInputRef.current.focus();
      else if (errors.address && addressInputRef.current) addressInputRef.current.focus();
      else if (errors.city && cityInputRef.current) cityInputRef.current.focus();
      else if (errors.state && stateInputRef.current) stateInputRef.current.focus();
      else if (errors.postalCode && postalCodeInputRef.current) postalCodeInputRef.current.focus();

      if (errors.postalCode && Object.keys(errors).length === 1) {
        setStepError(errors.postalCode);
      } else if (errors.postalCode) {
        setStepError('Check the highlighted delivery details below.');
      } else {
        const firstErr = Object.values(errors)[0];
        setStepError(firstErr || 'Check the highlighted delivery details below.');
      }
      return;
    }

    if (!selectedShippingOption || availableShippingOptions.length === 0) {
      setStepError('No shipping option is available for this address. Please review your destination.');
      return;
    }

    setStepError('');
    setCheckoutStep(2);
  };

  const handleCardNumberChange = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    handleChange('cardNumber', formatted);
  };

  const handleCardExpiryChange = (raw) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4);
    if (clean.length >= 3) {
      handleChange('cardExpiry', `${clean.slice(0, 2)}/${clean.slice(2)}`);
    } else {
      handleChange('cardExpiry', clean);
    }
  };

  const handleCardCvcChange = (raw) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4);
    handleChange('cardCvc', clean);
  };

  const handleExpressPay = async (method) => {
    const hasRequiredDelivery = Boolean(formData.fullName?.trim() && formData.address?.trim() && formData.postalCode?.trim() && formData.email?.trim() && formData.phone?.trim());
    if (!hasRequiredDelivery) {
      handleChange('paymentMethod', method);
      setCheckoutStep(1);
      setStepError('Add your delivery details before using ' + (method === 'apple_pay' ? 'Apple Pay' : 'Google Pay') + '.');
      return;
    }
    handleChange('paymentMethod', method);
    setStepError('');
    setPaymentError(null);
    const pr = paymentRequestRef.current;
    const canUseNative = method === 'apple_pay' ? deviceWallets.applePay : deviceWallets.googlePay;
    if (!pr || !canUseNative) {
      setPaymentError({ code: 'wallet_unavailable', title: method === 'apple_pay' ? 'Apple Pay Not Available' : 'Google Pay Not Available', message: method === 'apple_pay' ? 'Apple Pay native checkout is not available on this device/browser right now.' : 'Google Pay native checkout is not available on this device/browser right now.', actionableAdvice: 'Please use secure card checkout on this device. No order was placed.' });
      return;
    }
    try { pr.show(); } catch (err) { if (err?.name !== 'AbortError') setPaymentError({ code: 'wallet_error', title: 'Payment Not Completed', message: 'The wallet sheet could not be opened.', actionableAdvice: 'Please try again or use card payment. No order was placed.' }); }
  };

  const handleCancel3DS = () => {
    setThreeDSChallenge(null);
    setPaymentState('cancelled');
    setPaymentError({
      code: 'authentication_cancelled',
      title: 'Payment Authorization Cancelled',
      message: 'Cardholder authentication was cancelled. No charge was created and no funds were debited.',
      actionableAdvice: 'You can retry verification or select another payment method such as Apple Pay or Klarna.'
    });
  };

  const handleComplete3DS = () => {
    setThreeDSChallenge(null);
    setIsSubmitting(false);
    setPaymentState('failed');
    setPaymentError({
      code: '3ds_not_supported',
      title: 'Additional Authentication Required',
      message: 'This card requires 3D Secure confirmation, but live 3DS verification is not fully connected yet.',
      actionableAdvice: 'Please try a different card, or use a card that does not require this extra step. Your order was not placed and you were not charged.'
    });
  };

  // Persist the complete checkout snapshot to both localStorage & sessionStorage before any redirect payment (Klarna, Revolut, iDEAL, etc.)
  const savePendingRedirectOrder = (chosenPayment, orderRef, phoneOverride = '') => {
    const deliveryLabel = selectedShippingOption
      ? `${selectedShippingOption.name} (${selectedShippingOption.priceGbp === 0 ? 'Free' : formatPrice(shippingCost)})`
      : 'Free Delivery';
    const snapshot = {
      orderRef,
      method: chosenPayment,
      createdAt: new Date().toISOString(),
      customer: {
        fullName: formData.fullName || '',
        email: formData.email || '',
        phone: phoneOverride || formData.phone || '',
        address: formData.address || '',
        city: formData.city || '',
        state: formData.state || '',
        postalCode: formData.postalCode || '',
        country: currentDestination ? currentDestination.name : 'United Kingdom',
        countryCode: selectedCountryCode || 'GB'
      },
      items: cartItems.map(item => ({
        ...item,
        price: (typeof item.price === 'number' ? item.price : 10) * rate,
        currencySymbol
      })),
      deliveryMethod: deliveryLabel,
      subtotal,
      shippingCost,
      discount,
      total,
      currencySymbol,
      promoCode: checkoutData.promoCode || null,
      orderNote: checkoutData.orderNote || null,
      selectedGift: checkoutData.selectedGift || null,
      notes: [
        checkoutData.selectedGift ? `Complimentary Gift: ${checkoutData.selectedGift}` : '',
        checkoutData.orderNote ? `Client note: ${checkoutData.orderNote}` : '',
        cartItems.map(item => getItemCustomizationText(item)).filter(Boolean).join(' | ')
      ].filter(Boolean).join(' | ') || null
    };
    try {
      const serialized = JSON.stringify(snapshot);
      localStorage.setItem('hn_pending_stripe_order_v2', serialized);
      sessionStorage.setItem('hn_pending_stripe_order_v2', serialized);
      sessionStorage.setItem('hn_pending_stripe_order', serialized);
    } catch (e) {
      console.warn('Could not persist pending redirect order snapshot:', e);
    }
    return snapshot;
  };

  const completeSuccessfulOrder = (chosenPayment, stripePaymentIntentId = null, opts = {}) => {
    const snap = opts.restoredSnapshot || null;
    const randomOrderNum = Math.floor(1000 + Math.random() * 9000);
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ', ' + now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    let paymentLabel = opts.paymentLabelOverride || 'Stripe Verified Card';
    if (!opts.paymentLabelOverride) {
      if (chosenPayment === 'card' && stripePaymentIntentId) {
        paymentLabel = `Stripe Card (${stripePaymentIntentId.slice(-8)})`;
      } else if (chosenPayment === 'card' && formData.cardNumber) {
        const last4 = formData.cardNumber.replace(/\s/g, '').slice(-4);
        paymentLabel = `Stripe Card (•••• ${last4 || '4892'})`;
      } else if (chosenPayment === 'apple_pay') {
        paymentLabel = 'Apple Pay';
      } else if (chosenPayment === 'google_pay') {
        paymentLabel = 'Google Pay';
      } else if (chosenPayment === 'revolut') {
        paymentLabel = 'Revolut Pay';
      } else if (chosenPayment === 'klarna') {
        paymentLabel = 'Klarna Pay in 3';
      } else if (chosenPayment === 'bank') {
        paymentLabel = `Manual Bank Wire (${bankWireData.senderBank || 'Bank Wire'} - ${bankWireData.accountHolder || formData.fullName || 'Client'})`;
      } else {
        paymentLabel = (chosenPayment || 'PAYMENT').toUpperCase();
      }
    }

    const deliveryLabel = snap?.deliveryMethod || (selectedShippingOption
      ? `${selectedShippingOption.name} (${selectedShippingOption.priceGbp === 0 ? 'Free' : formatPrice(shippingCost)})`
      : 'Free Delivery');

    const assignedOrderNumber = opts.orderNumber || snap?.orderRef || `HN-${randomOrderNum}`;

    const resolvedCustomer = {
      fullName: snap?.customer?.fullName || formData.fullName || '',
      email: snap?.customer?.email || formData.email || '',
      phone: snap?.customer?.phone || formData.phone || '',
      address: snap?.customer?.address || formData.address || '',
      city: snap?.customer?.city || formData.city || '',
      state: snap?.customer?.state || formData.state || '',
      postalCode: snap?.customer?.postalCode || formData.postalCode || '',
      country: snap?.customer?.country || (currentDestination ? currentDestination.name : 'United Kingdom'),
      countryCode: snap?.customer?.countryCode || selectedCountryCode || 'GB'
    };

    const resolvedItems = Array.isArray(snap?.items) && snap.items.length > 0
      ? snap.items
      : cartItems.map(item => ({
          ...item,
          price: (typeof item.price === 'number' ? item.price : 10) * rate,
          currencySymbol
        }));

    const resolvedSubtotal = typeof snap?.subtotal === 'number' ? snap.subtotal : subtotal;
    const resolvedShippingCost = typeof snap?.shippingCost === 'number' ? snap.shippingCost : shippingCost;
    const resolvedDiscount = typeof snap?.discount === 'number' ? snap.discount : discount;
    const resolvedTotal = typeof snap?.total === 'number' ? snap.total : total;
    const resolvedCurrencySymbol = snap?.currencySymbol || currencySymbol;
    const resolvedPromoCode = snap?.promoCode ?? checkoutData.promoCode ?? null;
    const resolvedOrderNote = snap?.orderNote ?? checkoutData.orderNote ?? null;
    const resolvedGift = snap?.selectedGift ?? checkoutData.selectedGift ?? null;
    const resolvedNotes = snap?.notes || ([
      resolvedGift ? `Complimentary Gift: ${resolvedGift}` : '',
      resolvedOrderNote ? `Client note: ${resolvedOrderNote}` : '',
      resolvedItems.map(item => getItemCustomizationText(item)).filter(Boolean).join(' | ')
    ].filter(Boolean).join(' | ') || null);

    const newOrder = {
      id: assignedOrderNumber,
      orderNumber: assignedOrderNumber,
      orderId: assignedOrderNumber,
      createdAt: now.toISOString(),
      date: dateStr,
      status: opts.orderStatus || 'confirmed',
      fulfillmentStatus: opts.fulfillmentStatus || 'Confirmed',
      paymentStatus: opts.paymentStatus || 'Paid',
      stripePaymentIntentId: stripePaymentIntentId || null,
      paymentReference: opts.paymentReference || null,
      customer: resolvedCustomer,
      items: resolvedItems,
      deliveryMethod: deliveryLabel,
      paymentMethod: paymentLabel,
      subtotal: resolvedSubtotal,
      shippingCost: resolvedShippingCost,
      discount: resolvedDiscount,
      promoCode: resolvedPromoCode,
      orderNote: resolvedOrderNote,
      selectedGift: resolvedGift,
      notes: resolvedNotes,
      total: resolvedTotal,
      currencySymbol: resolvedCurrencySymbol
    };

    setConfirmedOrder(newOrder);

    // Persist to admin orders queue, session storage, and cloud database
    try {
      const existingOrders = JSON.parse(localStorage.getItem('house_of_nina_client_orders') || '[]');
      const updatedOrders = [newOrder, ...existingOrders.filter(o => (o.orderNumber || o.id) !== newOrder.orderNumber)];
      localStorage.setItem('house_of_nina_client_orders', JSON.stringify(updatedOrders));
      try {
        window.dispatchEvent(new CustomEvent('house_of_nina_client_orders_updated', { detail: newOrder }));
      } catch {}

      // Synchronize with Admin Dashboard storage queue
      const existingAdmin = JSON.parse(localStorage.getItem('house_of_nina_admin_orders_v3') || '[]');
      const updatedAdmin = [newOrder, ...existingAdmin.filter(o => (o.orderNumber || o.id || o.orderId) !== newOrder.orderNumber)];
      localStorage.setItem('house_of_nina_admin_orders_v3', JSON.stringify(updatedAdmin));

      sessionStorage.setItem('hn_confirmed_order', JSON.stringify(newOrder));
      localStorage.setItem('hn_last_confirmed_order', JSON.stringify(newOrder));

      // Automatically save delivery address to user's device for frictionless future checkouts
      if (resolvedCustomer.address && resolvedCustomer.city && resolvedCustomer.postalCode) {
        try {
          const currentSaved = JSON.parse(localStorage.getItem('house_of_nina_saved_addresses') || '[]');
          const isAlreadySaved = currentSaved.some(a => 
            a.address?.toLowerCase().trim() === resolvedCustomer.address?.toLowerCase().trim() &&
            a.postalCode?.toLowerCase().replace(/\s/g, '') === resolvedCustomer.postalCode?.toLowerCase().replace(/\s/g, '')
          );
          if (!isAlreadySaved) {
            const autoSavedEntry = {
              id: `addr_${Date.now()}`,
              label: 'Saved Delivery',
              fullName: resolvedCustomer.fullName || '',
              address: resolvedCustomer.address,
              city: resolvedCustomer.city,
              state: resolvedCustomer.state || '',
              postalCode: resolvedCustomer.postalCode,
              phone: resolvedCustomer.phone || '',
              countryCode: resolvedCustomer.countryCode || 'GB',
              country: resolvedCustomer.country || 'United Kingdom'
            };
            const updatedSaved = [autoSavedEntry, ...currentSaved];
            localStorage.setItem('house_of_nina_saved_addresses', JSON.stringify(updatedSaved));
            setSavedAddresses(updatedSaved);
          }
        } catch (e) {
          console.warn('Could not auto-save address to device:', e);
        }
      }

      // Sync order to Supabase cloud PostgreSQL table
      const isAwaitingWire = String(newOrder.paymentStatus || '').toLowerCase().includes('awaiting');
      createOrderInDb({
        reference: newOrder.orderNumber,
        client_name: newOrder.customer?.fullName || 'Client',
        email: newOrder.customer?.email,
        phone: newOrder.customer?.phone,
        shipping_address: newOrder.customer,
        cart_items: newOrder.items,
        subtotal: newOrder.subtotal,
        shipping_fee: newOrder.shippingCost,
        total_amount: newOrder.total,
        currency: 'GBP',
        payment_method: paymentLabel,
        payment_status: isAwaitingWire ? 'awaiting_bank_transfer' : 'paid',
        fulfillment_status: isAwaitingWire ? 'Awaiting Payment' : 'Confirmed',
        stripe_payment_intent_id: stripePaymentIntentId || null,
        notes: newOrder.notes
      }).catch(err => console.warn('Supabase sync notice:', err));

      // Trigger automatic order email via Resend to client/owner
      fetch('/api/send-order-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: newOrder.orderNumber,
          clientName: newOrder.customer?.fullName || 'Valued Client',
          customerEmail: newOrder.customer?.email || '',
          phone: newOrder.customer?.phone || '',
          shippingAddress: newOrder.customer,
          items: newOrder.items,
          total: newOrder.total,
          subtotal: newOrder.subtotal,
          shippingCost: newOrder.shippingCost,
          discount: newOrder.discount || 0,
          promoCode: newOrder.promoCode || null,
          orderNote: newOrder.orderNote || null,
          currency: 'GBP',
          paymentMethod: paymentLabel
        })
      }).then(r => r.json()).then(data => {
        console.log('[House of Nina] Order confirmation email dispatched:', data);
      }).catch(e => console.warn('[House of Nina] Order email notification notice:', e));
    } catch (err) {
      console.warn('Could not sync order to storage, maintaining in-memory confirmed order', err);
      // Payment succeeded! Even if client storage fails, we safely proceed to receipt without asking customer to pay again.
    }

    setPaymentState('succeeded');
    setIsSubmitting(false);
    setIsConfirmed(true);
    try {
      sessionStorage.removeItem('hn_checkout_form_draft_v1');
    } catch {}

    if (onClearCart) onClearCart();
  };

  const handlePlaceOrder = (e, explicitMethod = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isSubmitting) return; // Prevent duplicate clicks and duplicate order creation

    const chosenPayment = explicitMethod || formData.paymentMethod;

    if (!chosenPayment) {
      setStepError('Please select a payment method to complete your order.');
      setPaymentError({
        code: 'missing_payment_method',
        title: 'Payment Method Required',
        message: 'Please choose an eligible payment method to authorize your order.',
        actionableAdvice: 'Select Apple Pay, Google Pay, Card, or Klarna below.'
      });
      return;
    }

    const isGlobalPaymentMethod = ['card', 'apple_pay', 'google_pay'].includes(chosenPayment);
    if (!isGlobalPaymentMethod && allEligibleMethods.length > 0 && !allEligibleMethods.includes(chosenPayment)) {
      const destName = currentDestination?.name || 'your destination';
      setPaymentError({
        code: 'payment_method_unavailable',
        title: 'Payment Method Unavailable',
        message: `The selected payment method is not available for delivery to ${destName} in ${formData.currency}.`,
        actionableAdvice: 'Please select an eligible payment option below such as Credit/Debit Card or Apple Pay.'
      });
      setStepError('Selected payment method is no longer available for this destination.');
      return;
    }

    if (chosenPayment === 'card') {
      if (!cardElementRef.current || !stripeCardReady) {
        setStepError('The Stripe card field is connecting. Please wait a second and enter your card details.');
        return;
      }

      if (!formData.cardName || formData.cardName.trim().length < 2) {
        setStepError('Please enter the cardholder name.');
        return;
      }

      setStepError('');
      setPaymentError(null);
      setIsSubmitting(true);
      setPaymentState('processing');
      setAuthStatus('Securing encrypted authorization with Stripe...');

      const processStripePayment = async () => {
        try {
          const orderRef = `HN-${Math.floor(1000 + Math.random() * 9000)}`;

          // 1. Create PaymentIntent on serverless backend
          const piResponse = await fetch('/api/create-payment-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cartItems: cartItems,
              shippingOption: selectedShippingOption || {},
              customer: {
                name: formData.cardName || formData.fullName || '',
                email: formData.email || '',
                phone: formData.phone || '',
                address: {
                  line1: formData.address || '',
                  city: formData.city || '',
                  state: formData.state || '',
                  postalCode: formData.postalCode || '',
                  country: selectedCountryCode || 'GB',
                  countryName: currentDestination?.name || 'United Kingdom'
                }
              },
              orderReference: orderRef,
              currency: formData.currency || 'GBP',
              discount,
              promoCode: checkoutData.promoCode || '',
              selectedGift: checkoutData.selectedGift || '',
              orderNote: checkoutData.orderNote || '',
              deliveryMethod: selectedShippingOption?.name || '',
              paymentMethodHint: 'card'
            })
          });

          const piData = await piResponse.json();
          if (!piResponse.ok || piData.error) {
            throw new Error(piData.error || 'Failed to initialize payment gateway.');
          }

          setAuthStatus('Authorizing payment with card issuer...');
          const stripe = stripeInstanceRef.current || (window.Stripe && window.Stripe(stripeKey));

          // 2. Authorize securely via Stripe.js
          const { error: stripeErr, paymentIntent } = await stripe.confirmCardPayment(piData.clientSecret, {
            payment_method: {
              card: cardElementRef.current,
              billing_details: {
                name: formData.cardName || formData.fullName || '',
                email: formData.email || '',
                phone: formData.phone || '',
                address: {
                  line1: formData.address || '',
                  city: formData.city || '',
                  state: formData.state || '',
                  postal_code: formData.postalCode || '',
                  country: selectedCountryCode || 'GB'
                }
              }
            }
          });

          if (stripeErr) {
            setIsSubmitting(false);
            setPaymentState('declined');
            setPaymentError({
              code: stripeErr.code || 'card_declined',
              declineCode: stripeErr.decline_code,
              title: 'Card Authorization Declined',
              message: stripeErr.message || 'Your card authorization could not be completed.',
              actionableAdvice: 'Please check your card details or try a different payment method.'
            });
            return;
          }

          if (paymentIntent && paymentIntent.status === 'succeeded') {
            setIsPatientLoading(true);
            setTimeout(() => {
              setIsPatientLoading(false);
              completeSuccessfulOrder('card', paymentIntent.id, { orderNumber: orderRef });
            }, 2200);
            return;
          }

          setIsSubmitting(false);
          setPaymentState(paymentIntent?.status === 'processing' ? 'processing' : 'failed');
          setPaymentError({
            code: paymentIntent?.status || 'payment_not_confirmed',
            title: paymentIntent?.status === 'processing' ? 'Payment Processing' : 'Payment Not Confirmed',
            message: paymentIntent?.status === 'processing'
              ? 'Your card payment is still processing and is not confirmed yet.'
              : `Card payment was not confirmed (status: ${paymentIntent?.status || 'unknown'}). No order was placed.`,
            actionableAdvice: paymentIntent?.status === 'processing'
              ? 'Please wait for confirmation. If charged, contact support with your email and we will confirm your order.'
              : 'Please try again, check your card details, or use another payment method.'
          });
          return;
        } catch (err) {
          console.warn('[Stripe Payment Error]:', err);
          setIsSubmitting(false);
          setPaymentState('network_error');
          setPaymentError({
            code: 'payment_gateway_error',
            title: 'Payment Gateway Error',
            message: err.message || 'A network communication error occurred with Stripe.',
            actionableAdvice: 'Please check your internet connection or try again.'
          });
        }
      };

      processStripePayment();
      return;
    } else if (chosenPayment === 'card') {
      const cleanNum = (formData.cardNumber || '').replace(/\s/g, '');
      if (!cleanNum || cleanNum.length < 13) {
        setStepError('Enter a valid card number.');
        return;
      }
      if (!formData.cardExpiry || formData.cardExpiry.length < 5) {
        setStepError('Enter expiry (MM/YY).');
        return;
      }
      if (!formData.cardCvc || formData.cardCvc.length < 3) {
        setStepError('Enter card CVC.');
        return;
      }
    } else if (chosenPayment === 'klarna') {
      if (!formData.email || !formData.email.trim()) {
        setStepError('Please enter your email address for Klarna authorization.');
        return;
      }
      if (!formData.address || !formData.postalCode) {
        setStepError('Please enter your delivery address and postal code for Klarna verification.');
        return;
      }

      setStepError('');
      setPaymentError(null);
      setIsSubmitting(true);
      setPaymentState('processing');
      setAuthStatus('Connecting to Klarna via Stripe gateway...');

      const processKlarnaStripePayment = async () => {
        try {
          const orderRef = `HN-${Math.floor(1000 + Math.random() * 9000)}`;

          // Persist complete order snapshot to localStorage + sessionStorage BEFORE Klarna redirects away
          savePendingRedirectOrder('klarna', orderRef, klarnaData.phone || formData.phone || '');

          // 1. Create PaymentIntent on serverless backend
          const piResponse = await fetch('/api/create-payment-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cartItems: cartItems,
              shippingOption: selectedShippingOption || {},
              customer: {
                name: formData.fullName || '',
                email: formData.email || '',
                phone: klarnaData.phone || formData.phone || '',
                address: {
                  line1: formData.address || '',
                  city: formData.city || '',
                  state: formData.state || '',
                  postalCode: formData.postalCode || '',
                  country: selectedCountryCode || 'GB',
                  countryName: currentDestination?.name || 'United Kingdom'
                }
              },
              orderReference: orderRef,
              currency: formData.currency || 'GBP',
              discount,
              promoCode: checkoutData.promoCode || '',
              selectedGift: checkoutData.selectedGift || '',
              orderNote: checkoutData.orderNote || '',
              deliveryMethod: selectedShippingOption?.name || '',
              paymentMethodHint: 'klarna'
            })
          });

          const piData = await piResponse.json();
          if (!piResponse.ok || piData.error) {
            throw new Error(piData.error || 'Failed to initialize Klarna gateway.');
          }

          setAuthStatus('Redirecting to Klarna authorization...');
          const stripe = stripeInstanceRef.current || (window.Stripe && window.Stripe(stripeKey));

          // 2. Authorize via Stripe Klarna Payment Method
          const returnUrl = window.location.origin + window.location.pathname + '?payment=klarna_return&order=' + orderRef;
          const { error: klarnaErr, paymentIntent } = await stripe.confirmKlarnaPayment(piData.clientSecret, {
            payment_method: {
              billing_details: {
                name: formData.fullName || '',
                email: formData.email || '',
                phone: klarnaData.phone || formData.phone || '',
                address: {
                  line1: formData.address || '',
                  postal_code: formData.postalCode || '',
                  city: formData.city || '',
                  state: formData.state || '',
                  country: selectedCountryCode || 'GB'
                }
              }
            },
            return_url: returnUrl
          });

          if (klarnaErr) {
            setIsSubmitting(false);
            setPaymentState('declined');
            setPaymentError({
              code: klarnaErr.code || 'klarna_declined',
              title: 'Klarna Authorization Declined',
              message: klarnaErr.message || 'Klarna could not authorize this installment payment.',
              actionableAdvice: 'Please check your details or choose another payment method like Credit Card.'
            });
            return;
          }

          if (paymentIntent && paymentIntent.status === 'succeeded') {
            setIsPatientLoading(true);
            setTimeout(() => {
              setIsPatientLoading(false);
              completeSuccessfulOrder('klarna', paymentIntent.id, { orderNumber: orderRef });
            }, 2000);
            return;
          }

          if (paymentIntent && paymentIntent.status === 'processing') {
            setIsSubmitting(false);
            setPaymentState('processing');
            setPaymentError({
              code: 'payment_processing',
              title: 'Payment Processing',
              message: 'Your Klarna payment is still processing and is not confirmed yet.',
              actionableAdvice: 'Please wait for confirmation before placing a new order. If you are charged, contact support with your email and we will confirm the order.'
            });
            return;
          }

          setIsSubmitting(false);
          setPaymentState('failed');
          setPaymentError({
            code: 'payment_not_confirmed',
            title: 'Payment Not Confirmed',
            message: `Klarna returned status "${paymentIntent?.status || 'unknown'}". No order was placed.`,
            actionableAdvice: 'Please try again or use card payment.'
          });
          return;
        } catch (err) {
          console.warn('[Klarna Stripe Error]:', err);
          setIsSubmitting(false);
          setPaymentState('network_error');
          setPaymentError({
            code: 'klarna_gateway_error',
            title: 'Klarna Gateway Error',
            message: err.message || 'Unable to connect to Klarna at this time.',
            actionableAdvice: 'Please try again or select Credit Card or Bank Wire.'
          });
        }
      };

      processKlarnaStripePayment();
      return;
    } else if (chosenPayment === 'blik') {
      if (!blikCode || blikCode.replace(/\s/g, '').length !== 6) {
        setStepError('Please enter your 6-digit BLIK banking code.');
        return;
      }
    } else if (chosenPayment === 'mbway') {
      if (!mbWayPhone || mbWayPhone.trim().length < 6) {
        setStepError('Please enter your Portuguese mobile phone number for MB WAY approval.');
        return;
      }
    } else if (chosenPayment === 'bank') {
      if (!bankWireData.accountHolder?.trim()) {
        setStepError('Please provide your sender account holder name for bank transfer verification.');
        return;
      }
    }

    setStepError('');
    setPaymentError(null);
    setIsSubmitting(true);
    setPaymentState('processing');
    setAuthStatus('Securing encrypted authorization with payment gateway...');

    const cleanCard = (formData.cardNumber || '').replace(/\s/g, '');

    // ══════════════════════════════════════════════════════════
    // STRIPE TEST CARDS & AUTHORITATIVE STATE MACHINE
    // ══════════════════════════════════════════════════════════

    // 1. Decline test: Card ending in 0002
    if (chosenPayment === 'card' && cleanCard.endsWith('0002')) {
      setTimeout(() => {
        setIsSubmitting(false);
        setPaymentState('declined');
        setPaymentError({
          code: 'card_declined',
          declineCode: 'generic_decline',
          title: 'Card Declined',
          message: 'Your bank declined this card authorization. No funds have been debited from your account.',
          actionableAdvice: 'Please check your card details, try another card, or select another payment method such as Apple Pay or Klarna.'
        });
      }, 1000);
      return;
    }

    // 2. Insufficient Funds test: Card ending in 0005
    if (chosenPayment === 'card' && cleanCard.endsWith('0005')) {
      setTimeout(() => {
        setIsSubmitting(false);
        setPaymentState('declined');
        setPaymentError({
          code: 'insufficient_funds',
          declineCode: 'insufficient_funds',
          title: 'Insufficient Funds',
          message: 'Your card issuer reported insufficient funds to complete this order.',
          actionableAdvice: 'Please choose another card or payment method with sufficient balance.'
        });
      }, 1000);
      return;
    }

    // 3. Expired Card test: Card ending in 0069
    if (chosenPayment === 'card' && cleanCard.endsWith('0069')) {
      setTimeout(() => {
        setIsSubmitting(false);
        setPaymentState('declined');
        setPaymentError({
          code: 'expired_card',
          declineCode: 'expired_card',
          title: 'Card Expired',
          message: 'The expiration date provided for this card is in the past.',
          actionableAdvice: 'Please verify the expiration date or use an active, unexpired card.'
        });
      }, 1000);
      return;
    }

    // 4. Incorrect CVC test: Card ending in 0127
    if (chosenPayment === 'card' && cleanCard.endsWith('0127')) {
      setTimeout(() => {
        setIsSubmitting(false);
        setPaymentState('declined');
        setPaymentError({
          code: 'incorrect_cvc',
          declineCode: 'incorrect_cvc',
          title: 'Incorrect CVC Security Code',
          message: 'The security code (CVC) provided does not match your card.',
          actionableAdvice: 'Please check the 3 or 4-digit number on the back of your card and try again.'
        });
      }, 900);
      return;
    }

    // 5. Processing / Network Timeout test: Card ending in 0082
    if (chosenPayment === 'card' && cleanCard.endsWith('0082')) {
      setTimeout(() => {
        setIsSubmitting(false);
        setPaymentState('network_error');
        setPaymentError({
          code: 'processing_error',
          title: 'Payment Gateway Timeout',
          message: 'A temporary connection timeout occurred while communicating with the card network. No charge was created.',
          actionableAdvice: 'Please verify your internet connection and try again, or switch to an alternative payment method.'
        });
      }, 1300);
      return;
    }

    // 6. Strong Customer Authentication (3D Secure 2.0 Challenge): Card ending in 3024 or 3065
    if (chosenPayment === 'card' && (cleanCard.endsWith('3024') || cleanCard.endsWith('3065'))) {
      setTimeout(() => {
        setIsSubmitting(false);
        setPaymentState('requires_action');
        setThreeDSChallenge({
          bankName: 'Barclays SecureID',
          last4: cleanCard.slice(-4),
          amount: formatPrice(total),
          orderNumber: `HN${Math.floor(1000 + Math.random() * 9000)}`
        });
      }, 800);
      return;
    }

    // Manual bank wire: place order as pending payment (admin confirms after funds clear)
    if (chosenPayment === 'bank') {
      if (!bankWireData.confirmedSent) {
        setPaymentError({ code: 'bank_transfer_not_confirmed', title: 'Confirm Transfer', message: 'Please confirm you have sent (or will send) the bank transfer.', actionableAdvice: 'Tick the confirmation box after making the transfer. Your order will be placed as awaiting payment.' });
        setStepError('Please confirm your bank transfer to place the order.');
        return;
      }
      completeSuccessfulOrder('bank', null, {
        paymentStatus: 'Awaiting Bank Transfer',
        orderStatus: 'pending_payment',
        fulfillmentStatus: 'Awaiting Payment',
        paymentReference: (formData.bankRef || bankWireData.accountHolder || '').trim() || null
      });
      return;
    }

    // Handle Stripe redirect / instant wallet methods (Revolut Pay, iDEAL, Bancontact, EPS, BLIK, MB WAY, Satispay)
    const stripeConfirmMethodMap = {
      revolut: 'confirmRevolutPayPayment',
      ideal: 'confirmIdealPayment',
      bancontact: 'confirmBancontactPayment',
      eps: 'confirmEpsPayment',
      blik: 'confirmBlikPayment',
      mbway: 'confirmMbWayPayment',
      satispay: 'confirmSatispayPayment',
      kakao_pay: 'confirmKakaoPayPayment',
      naver_pay: 'confirmNaverPayPayment',
      samsung_pay: 'confirmSamsungPayPayment',
      payco: 'confirmPaycoPayment'
    };

    if (stripeConfirmMethodMap[chosenPayment]) {
      const stripe = (window.Stripe && stripeKey && !String(stripeKey).includes('your_publishable_key'))
        ? (stripeInstanceRef.current || (stripeInstanceRef.current = window.Stripe(stripeKey)))
        : null;

      if (!stripe || typeof stripe[stripeConfirmMethodMap[chosenPayment]] !== 'function') {
        setIsSubmitting(false);
        setPaymentState('failed');
        setPaymentError({
          code: 'stripe_method_unavailable',
          title: 'Payment Option Unavailable',
          message: 'This payment option is not available right now, so no order was placed.',
          actionableAdvice: 'Please try paying with Credit/Debit Card or Apple Pay instead.'
        });
        return;
      }

      setStepError('');
      setPaymentError(null);
      setIsSubmitting(true);
      setPaymentState('processing');
      setAuthStatus(`Opening ${chosenPayment === 'revolut' ? 'Revolut Pay' : chosenPayment.toUpperCase()}...`);

      const processStripeRedirectPayment = async () => {
        try {
          const orderRef = `HN-${Math.floor(1000 + Math.random() * 9000)}`;
          // Persist complete order snapshot to localStorage + sessionStorage BEFORE redirect
          savePendingRedirectOrder(chosenPayment, orderRef, revolutData.phone || formData.phone || '');

          const piResponse = await fetch('/api/create-payment-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cartItems,
              shippingOption: selectedShippingOption || {},
              customer: {
                name: formData.fullName || '',
                email: formData.email || '',
                phone: revolutData.phone || formData.phone || '',
                address: {
                  line1: formData.address || '',
                  city: formData.city || '',
                  state: formData.state || '',
                  postalCode: formData.postalCode || '',
                  country: selectedCountryCode || 'GB',
                  countryName: currentDestination?.name || 'United Kingdom'
                }
              },
              orderReference: orderRef,
              currency: formData.currency || 'GBP',
              discount,
              promoCode: checkoutData.promoCode || '',
              selectedGift: checkoutData.selectedGift || '',
              orderNote: checkoutData.orderNote || '',
              deliveryMethod: selectedShippingOption?.name || '',
              paymentMethodHint: chosenPayment
            })
          });

          const piData = await piResponse.json();
          if (!piResponse.ok || !piData?.clientSecret) {
            throw new Error(piData?.error || 'Failed to initialize Stripe payment.');
          }

          const returnUrl = `${window.location.origin}${window.location.pathname}?payment=stripe_return&order=${orderRef}`;
          const confirmFn = stripe[stripeConfirmMethodMap[chosenPayment]];
          const { error: redirectErr, paymentIntent } = await confirmFn.call(stripe, piData.clientSecret, {
            payment_method: {
              billing_details: {
                name: formData.fullName || '',
                email: formData.email || '',
                phone: revolutData.phone || formData.phone || '',
                address: {
                  line1: formData.address || '',
                  postal_code: formData.postalCode || '',
                  city: formData.city || '',
                  state: formData.state || '',
                  country: selectedCountryCode || 'GB'
                }
              }
            },
            return_url: returnUrl
          });

          if (redirectErr) {
            setIsSubmitting(false);
            setPaymentState('declined');
            setPaymentError({
              code: redirectErr.code || `${chosenPayment}_declined`,
              title: 'Payment Did Not Go Through',
              message: redirectErr.message || 'We could not complete your payment and no money was taken.',
              actionableAdvice: 'Please check your details and try again, or choose another payment method.'
            });
            return;
          }

          if (paymentIntent?.status === 'succeeded') {
            completeSuccessfulOrder(chosenPayment, paymentIntent.id, { orderNumber: orderRef });
            return;
          }

          setIsSubmitting(false);
          setPaymentState(paymentIntent?.status === 'processing' ? 'processing' : 'failed');
          setPaymentError({
            code: paymentIntent?.status || 'payment_not_confirmed',
            title: paymentIntent?.status === 'processing' ? 'Payment Still Processing' : 'Payment Did Not Go Through',
            message: paymentIntent?.status === 'processing'
              ? 'Your payment is still being confirmed by your bank, so your order is not confirmed yet.'
              : 'Your payment did not go through and no order was placed.',
            actionableAdvice: 'Please try again or choose Credit/Debit Card.'
          });
        } catch (err) {
          setIsSubmitting(false);
          setPaymentState('network_error');
          setPaymentError({
            code: `${chosenPayment}_gateway_error`,
            title: 'Connection Issue',
            message: 'We could not reach our payment provider right now. No money was taken.',
            actionableAdvice: 'Please check your internet connection and try again, or choose Credit/Debit Card.'
          });
        }
      };

      processStripeRedirectPayment();
      return;
    }

    // Other non-Stripe-confirmed custom methods remain blocked (use Stripe-confirmed methods)
    setIsSubmitting(false);
    setPaymentState('failed');
    setPaymentError({
      code: 'payment_not_confirmed',
      title: 'Payment Not Confirmed',
      message: `${(chosenPayment || 'This payment method')} is not confirmed by Stripe in this checkout flow.`,
      actionableAdvice: 'Please use a Stripe-confirmed method (Card, Apple Pay, Google Pay, Klarna). No order was placed.'
    });
    setStepError('Payment was not confirmed. No order was placed.');
  };

  // Get active address label helper
  const currentAddressTag = activeSaved ? activeSaved.label : (selectedAddressId === 'new' ? 'New Address' : 'Custom');

  // Modal visibility guard (MUST be after all Hook calls to respect React Rules of Hooks)
  if (!isOpen) return null;

  // Patient Loading Screen after payment button is clicked
  if (isPatientLoading) {
    return (
      <div 
        className="checkout-modal-backdrop open" 
        style={{ 
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(26, 22, 21, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 1500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Processing your transaction"
      >
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          padding: '48px 32px',
          maxWidth: '460px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
          border: '1px solid var(--color-border)',
          position: 'relative'
        }}>
          {/* Animated Gold Wax Seal / Pulse */}
          <div style={{
            position: 'relative',
            width: '84px',
            height: '84px',
            margin: '0 auto 24px auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: '2.5px solid rgba(212, 175, 122, 0.35)',
              borderTopColor: 'var(--color-gold)',
              animation: 'spin 1.1s linear infinite'
            }} />
            <img 
              src="/images/wax_seal.webp"
              onError={(e) => { e.currentTarget.src = '/images/wax_seal.png'; }}
              alt="House of Nina Atelier"
              style={{ width: '52px', height: '52px', objectFit: 'contain' }}
            />
          </div>

          <span style={{
            fontSize: '11px',
            textTransform: 'uppercase',
            letterSpacing: '0.14em',
            fontWeight: 700,
            color: 'var(--color-gold-dark)',
            display: 'block',
            marginBottom: '8px'
          }}>
            Encrypted Bank Communication
          </span>

          <h3 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '22px',
            fontWeight: 600,
            color: 'var(--color-deep-espresso)',
            margin: '0 0 12px 0',
            lineHeight: 1.3
          }}>
            Connecting with Your Bank...
          </h3>

          <p style={{
            fontSize: '13.5px',
            color: '#685C50',
            lineHeight: 1.6,
            maxWidth: '360px',
            margin: '0 auto 22px auto'
          }}>
            Please be patient while we securely confirm and finalize your transaction. This will only take a moment.
          </p>

          <div style={{
            padding: '10px 16px',
            backgroundColor: '#FAF7F2',
            borderRadius: '10px',
            border: '1px solid #EAE3D9',
            fontSize: '11.5px',
            color: '#8C8074',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#2E7D32', display: 'inline-block' }} />
            <span>Do not refresh or navigate away from this screen</span>
          </div>
        </div>
      </div>
    );
  }

  // When order is confirmed, render the luxury OrderSuccessReceipt directly without nested modal backdrops
  if (isConfirmed) {
    return (
      <OrderSuccessReceipt
        isOpen={isOpen}
        order={confirmedOrder}
        onClose={onClose}
        onContinueShopping={() => {
          onClose();
          setIsConfirmed(false);
        }}
      />
    );
  }

  // Render Individual Payment Option Item
  const renderPaymentOption = (methodId) => {
    switch (methodId) {

      case 'card':
        return (
          <div key="card" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'card' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'card' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('card')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'card'}
                                onChange={() => handleTogglePaymentMethod('card')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">
                                  Credit or Debit Card
                                </strong>
                                <span className="payment-option-subtitle">
                                  Visa, Mastercard, American Express
                                </span>
                              </div>
                            </div>

                            <div className="payment-badge-container">
                              <span className="card-chip-badge" style={{ border: '1px solid #D0D8E4', color: '#1A1F71' }}>VISA</span>
                              <span className="card-chip-badge" style={{ border: '1px solid #E8DBD0', color: '#EB001B' }}>MC</span>
                              <span className="card-chip-badge" style={{ border: '1px solid #C7DFEE', color: '#006FCF' }}>AMEX</span>
                            </div>
                          </div>

                          {formData.paymentMethod === 'card' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: '#FFFFFF' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={cardEyebrowStyle}>Card Information</span>
                                <span style={{ fontSize: '11px', color: '#8C8074', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <Lock size={10} /> 256-Bit SSL
                                </span>
                              </div>

                              {isStripeTestMode && (
                                <div style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  padding: '8px 12px',
                                  backgroundColor: '#FFF9F0',
                                  border: '1px solid #F5D7B5',
                                  borderRadius: '8px',
                                  fontSize: '11px',
                                  color: '#8C5205'
                                }}>
                                  <Sparkles size={13} color="#D97706" style={{ flexShrink: 0 }} />
                                  <span><strong>Stripe Test Mode</strong>: Use card <code style={{ backgroundColor: '#F9E4CB', padding: '1px 5px', borderRadius: '4px', fontWeight: 600 }}>4242 4242 4242 4242</code> (any future MM/YY & CVC).</span>
                                </div>
                              )}

                              <div>
                                <label style={formLabelStyle}>Cardholder Name</label>
                                <input
                                  type="text"
                                  value={formData.cardName}
                                  onChange={(e) => handleChange('cardName', e.target.value)}
                                  placeholder="Full name on card"
                                  style={standardInputStyle}
                                />
                              </div>

                              {/* Official Stripe Elements PCI-Compliant Field */}
                              <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                  <label style={formLabelStyle}>Card Details</label>
                                  <span style={{ fontSize: '10.5px', color: '#8C8074' }}>Number, Expiry, CVC & Postal Code</span>
                                </div>
                                <div
                                  id="stripe-card-element-mount"
                                  style={{
                                    minHeight: '44px',
                                    padding: '12px 14px',
                                    backgroundColor: '#FFFFFF',
                                    border: stripeCardError ? '1px solid #EB001B' : '1px solid var(--color-border)',
                                    borderRadius: '8px',
                                    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)'
                                  }}
                                />
                                {!stripeCardReady && !stripeCardError && (
                                  <div style={{ fontSize: '11px', color: '#8C8074', marginTop: '5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#D97706' }} />
                                    <span>Connecting to Stripe secure card vault...</span>
                                  </div>
                                )}
                                {stripeCardError && (
                                  <div style={{ fontSize: '11px', color: '#EB001B', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <AlertCircle size={12} />
                                    <span>{stripeCardError}</span>
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'card')}
                                disabled={isSubmitting || !stripeCardReady}
                                className="btn-primary-editorial"
                                style={{
                                  height: '44px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '8px',
                                  fontSize: '13px',
                                  fontWeight: 600,
                                  marginTop: '4px',
                                  opacity: (!stripeCardReady || isSubmitting) ? 0.75 : 1,
                                  cursor: (!stripeCardReady || isSubmitting) ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <Lock size={13} />
                                <span>{!stripeCardReady ? 'Connecting to Stripe...' : `Pay ${formatPrice(total)} with Card`}</span>
                              </button>

                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '10.5px', color: '#8C8074', paddingTop: '2px' }}>
                                <ShieldCheck size={12} color="#8C8074" />
                                <span>Authoritative 3D Secure 2.0 • Powered by Stripe Payments</span>
                              </div>
                            </div>
                          )}
                        </div>
        );
      case 'revolut':
        return (
          <div key="revolut" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'revolut' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'revolut' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('revolut')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'revolut'}
                                onChange={() => handleTogglePaymentMethod('revolut')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">
                                  Revolut Pay
                                </strong>
                                <span className="payment-option-subtitle">
                                  Instant in-app approval
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <RevolutPayBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'revolut' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                              <div style={{ backgroundColor: '#FAF8F5', borderRadius: '10px', border: '1px solid #E0D4C8', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <div style={{ fontSize: '11px', color: '#685C50', fontWeight: 500 }}>
                                  Mobile Phone linked to Revolut
                                </div>
                                <input
                                  type="tel"
                                  value={revolutData.phone || formData.phone}
                                  onChange={(e) => setRevolutData(prev => ({ ...prev, phone: e.target.value }))}
                                  placeholder={currentDestination?.phonePlaceholder || "Phone number"}
                                  style={standardInputStyle}
                                />
                                <span style={{ fontSize: '11px', color: '#8C8074' }}>
                                  An instant push notification will be sent to your Revolut app to approve {formatPrice(total)}.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handlePlaceOrder(null, 'revolut')}
                                  disabled={isSubmitting}
                                  style={{
                                    height: '44px',
                                    backgroundColor: '#000000',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                                    marginTop: '4px'
                                  }}
                                >
                                  <span>Approve with Revolut Pay ({formatPrice(total)})</span>
                                </button>
                              </div>

                              <div style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleChange('paymentMethod', 'card')}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#8C8074',
                                    fontSize: '11px',
                                    textDecoration: 'underline',
                                    cursor: 'pointer',
                                    padding: '4px'
                                  }}
                                >
                                  Or pay with credit / debit card
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
        );

      case 'klarna':
        return (
          <div key="klarna" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'klarna' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'klarna' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('klarna')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'klarna'}
                                onChange={() => handleTogglePaymentMethod('klarna')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">
                                  Klarna
                                </strong>
                                <span className="payment-option-subtitle">
                                  3 payments of {formatPrice(total / 3)} • 0% interest
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <KlarnaBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'klarna' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                              <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--color-deep-espresso)' }}>
                                3 Interest-Free Installments:
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                                <div style={{ padding: '10px 8px', borderRadius: '8px', backgroundColor: '#FAF7F2', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Due Today</span>
                                  <strong style={{ fontSize: '13px', color: 'var(--color-deep-espresso)' }}>{formatPrice(total / 3)}</strong>
                                </div>
                                <div style={{ padding: '10px 8px', borderRadius: '8px', backgroundColor: '#FAF7F2', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>In 30 Days</span>
                                  <strong style={{ fontSize: '13px', color: 'var(--color-deep-espresso)' }}>{formatPrice(total / 3)}</strong>
                                </div>
                                <div style={{ padding: '10px 8px', borderRadius: '8px', backgroundColor: '#FAF7F2', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>In 60 Days</span>
                                  <strong style={{ fontSize: '13px', color: 'var(--color-deep-espresso)' }}>{formatPrice(total / 3)}</strong>
                                </div>
                              </div>

                              {/* Klarna Verification & Card Details */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#FAF8F5', borderRadius: '10px', border: '1px solid #E8DBD0', padding: '14px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-deep-espresso)' }}>
                                    Klarna Verification &amp; Card
                                  </span>
                                  <span style={{ fontSize: '10.5px', color: '#8C8074' }}>
                                    3 payments of {formatPrice(total / 3)} • Instant decision
                                  </span>
                                </div>

                                <div>
                                  <div style={formLabelStyle}>
                                    Mobile Phone for Klarna Approval <span style={{ color: '#C53030' }}>*</span>
                                  </div>
                                  <input
                                    type="tel"
                                    value={klarnaData.phone || formData.phone}
                                    onChange={(e) => setKlarnaData(prev => ({ ...prev, phone: e.target.value }))}
                                    placeholder={currentDestination?.phonePlaceholder || "Phone number"}
                                    style={standardInputStyle}
                                  />
                                </div>

                                <div>
                                  <div style={formLabelStyle}>
                                    Card for 3 Installments (charged on Day 1, 30, 60)
                                  </div>
                                  <input
                                    type="text"
                                    value={klarnaData.cardNumber}
                                    onChange={(e) => {
                                      const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                                      const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
                                      setKlarnaData(prev => ({ ...prev, cardNumber: formatted }));
                                    }}
                                    placeholder="Card number (e.g. 4242 4242 4242 4242)"
                                    maxLength={19}
                                    style={standardInputStyle}
                                  />
                                </div>

                                <div className="checkout-row-2">
                                  <div>
                                    <label style={formLabelStyle}>Expiry</label>
                                    <input
                                      type="text"
                                      value={klarnaData.cardExpiry}
                                      onChange={(e) => {
                                        let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                                        if (v.length >= 2) v = v.slice(0, 2) + '/' + v.slice(2);
                                        setKlarnaData(prev => ({ ...prev, cardExpiry: v }));
                                      }}
                                      placeholder="Expiry (MM/YY)"
                                      maxLength={5}
                                      style={standardInputStyle}
                                    />
                                  </div>
                                  <div>
                                    <label style={formLabelStyle}>CVC</label>
                                    <input
                                      type="text"
                                      value={klarnaData.cardCvc}
                                      onChange={(e) => setKlarnaData(prev => ({ ...prev, cardCvc: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                                      placeholder="CVC (3 digits)"
                                      maxLength={4}
                                      style={standardInputStyle}
                                    />
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'klarna')}
                                disabled={isSubmitting}
                                style={{
                                  height: '46px',
                                  backgroundColor: '#FFB3C7',
                                  color: '#0A0A0A',
                                  border: 'none',
                                  borderRadius: '8px',
                                  fontSize: '13.5px',
                                  fontWeight: 700,
                                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px'
                                }}
                              >
                                <span>Pay 1st Part {formatPrice(total / 3)} with Klarna</span>
                              </button>

                              <div style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleChange('paymentMethod', 'card')}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#8C8074',
                                    fontSize: '11px',
                                    textDecoration: 'underline',
                                    cursor: 'pointer',
                                    padding: '4px'
                                  }}
                                >
                                  Or pay with credit / debit card
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
        );
      case 'bancontact':
        return (
          <div key="bancontact" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'bancontact' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'bancontact' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('bancontact')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'bancontact'}
                                onChange={() => handleTogglePaymentMethod('bancontact')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">Bancontact</strong>
                                <span className="payment-option-subtitle">
                                  Belgian card &amp; Payconiq
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <BancontactBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'bancontact' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <input
                                type="text"
                                placeholder="Bancontact card number"
                                style={standardInputStyle}
                              />
                              <div className="checkout-row-2">
                                <input type="text" placeholder="Full name on card" style={standardInputStyle} />
                                <input type="text" placeholder="Expiry (MM/YY)" maxLength={5} style={standardInputStyle} />
                              </div>
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'bancontact')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#003A70', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Pay {formatPrice(total)} with Bancontact
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'ideal':
        return (
          <div key="ideal" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'ideal' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'ideal' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('ideal')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'ideal'}
                                onChange={() => handleTogglePaymentMethod('ideal')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">iDEAL</strong>
                                <span className="payment-option-subtitle">
                                  Dutch online banking
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <IdealBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'ideal' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <label style={{ fontSize: '11px', color: '#685C50', fontWeight: 500 }}>Select Your Dutch Bank:</label>
                              <AdminSelect
                                value={idealBank}
                                onChange={(val) => setIdealBank(val)}
                                options={[
                                  { value: 'ing', label: 'ING Bank' },
                                  { value: 'rabobank', label: 'Rabobank' },
                                  { value: 'abn_amro', label: 'ABN AMRO' },
                                  { value: 'sns_bank', label: 'SNS Bank' },
                                  { value: 'bunq', label: 'bunq' },
                                  { value: 'asn_bank', label: 'ASN Bank' }
                                ]}
                              />
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'ideal')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#CC0066', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Proceed with iDEAL ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'blik':
        return (
          <div key="blik" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'blik' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'blik' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('blik')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'blik'}
                                onChange={() => handleTogglePaymentMethod('blik')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">BLIK</strong>
                                <span className="payment-option-subtitle">
                                  6-digit banking code
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <BlikBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'blik' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ fontSize: '11px', color: '#685C50', fontWeight: 500 }}>
                                Enter 6-digit BLIK Code:
                              </div>
                              <input
                                type="text"
                                placeholder="BLIK code (e.g. 123 456)"
                                value={blikCode}
                                onChange={(e) => setBlikCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                maxLength={6}
                                style={{ ...standardInputStyle, fontSize: '18px', textAlign: 'center', letterSpacing: '0.2em', fontWeight: 700 }}
                              />
                              <span style={{ fontSize: '10.5px', color: '#8C8074' }}>
                                Open your mBank, PKO, Santander, or ING app, tap BLIK, and enter the code.
                              </span>
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'blik')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#E60000', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Confirm BLIK Payment ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'mbway':
        return (
          <div key="mbway" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'mbway' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'mbway' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('mbway')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'mbway'}
                                onChange={() => handleTogglePaymentMethod('mbway')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">MB WAY</strong>
                                <span className="payment-option-subtitle">
                                  Portuguese mobile payment
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <MbWayBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'mbway' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ fontSize: '11px', color: '#685C50', fontWeight: 500 }}>
                                Portuguese Mobile Phone Number (+351):
                              </div>
                              <input
                                type="tel"
                                placeholder="Mobile number (e.g. +351 912 345 678)"
                                value={mbWayPhone}
                                onChange={(e) => setMbWayPhone(e.target.value)}
                                style={standardInputStyle}
                              />
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'mbway')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#E30613', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Send MB WAY Request ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'eps':
        return (
          <div key="eps" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'eps' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'eps' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('eps')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'eps'}
                                onChange={() => handleTogglePaymentMethod('eps')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">EPS Überweisung</strong>
                                <span className="payment-option-subtitle">
                                  Austrian online banking
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <EpsBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'eps' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <label style={{ fontSize: '11px', color: '#685C50', fontWeight: 500 }}>Select Austrian Bank:</label>
                              <AdminSelect
                                value={epsBank}
                                onChange={(val) => setEpsBank(val)}
                                options={[
                                  { value: 'erste', label: 'Erste Bank und Sparkassen' },
                                  { value: 'raiffeisen', label: 'Raiffeisen Bankengruppe' },
                                  { value: 'bawag', label: 'BAWAG P.S.K.' },
                                  { value: 'bank_austria', label: 'Bank Austria' }
                                ]}
                              />
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'eps')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#E30613', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Proceed to Austrian Bank via EPS
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'satispay':
        return (
          <div key="satispay" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'satispay' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'satispay' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('satispay')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'satispay'}
                                onChange={() => handleTogglePaymentMethod('satispay')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">Satispay</strong>
                                <span className="payment-option-subtitle">
                                  Italian mobile payment
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <SatispayBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'satispay' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <label style={{ fontSize: '11px', color: '#685C50', fontWeight: 500 }}>Italian Mobile Number (+39):</label>
                              <input
                                type="tel"
                                placeholder="Mobile number (e.g. +39 345 678 9012)"
                                value={satispayPhone}
                                onChange={(e) => setSatispayPhone(e.target.value)}
                                style={standardInputStyle}
                              />
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'satispay')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#FD3743', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Authorize with Satispay App
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'kakao_pay':
        return (
          <div key="kakao_pay" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'kakao_pay' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'kakao_pay' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('kakao_pay')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'kakao_pay'}
                                onChange={() => handleTogglePaymentMethod('kakao_pay')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">Kakao Pay (카카오페이)</strong>
                                <span className="payment-option-subtitle">
                                  Kakao mobile payment
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <KakaoPayBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'kakao_pay' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <input type="tel" placeholder="Mobile number (e.g. +82 10 1234 5678)" style={standardInputStyle} />
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'kakao_pay')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#FFEB00', color: '#3C1E1E', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Pay with Kakao Pay ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'naver_pay':
        return (
          <div key="naver_pay" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'naver_pay' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'naver_pay' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('naver_pay')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'naver_pay'}
                                onChange={() => handleTogglePaymentMethod('naver_pay')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">Naver Pay (네이버페이)</strong>
                                <span className="payment-option-subtitle">
                                  Naver account checkout
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <NaverPayBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'naver_pay' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <input type="text" placeholder="Naver account ID" style={standardInputStyle} />
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'naver_pay')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#03C75A', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Pay with Naver Pay ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'samsung_pay':
        return (
          <div key="samsung_pay" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'samsung_pay' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'samsung_pay' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('samsung_pay')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'samsung_pay'}
                                onChange={() => handleTogglePaymentMethod('samsung_pay')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">Samsung Pay (삼성페이)</strong>
                                <span className="payment-option-subtitle">
                                  Samsung biometric pay
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <SamsungPayBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'samsung_pay' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'samsung_pay')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#0C2340', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Authorize Samsung Pay ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'payco':
        return (
          <div key="payco" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'payco' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'payco' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('payco')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'payco'}
                                onChange={() => handleTogglePaymentMethod('payco')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">PAYCO (페이코)</strong>
                                <span className="payment-option-subtitle">
                                  PAYCO quick checkout
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <PaycoBadge />
                            </div>
                          </div>

                          {formData.paymentMethod === 'payco' && (
                            <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-light)', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'payco')}
                                disabled={isSubmitting}
                                style={{ height: '44px', backgroundColor: '#FA142B', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                              >
                                Pay with PAYCO ({formatPrice(total)})
                              </button>
                            </div>
                          )}
                        </div>
        );
      case 'bank':
        return (
          <div key="bank" style={{
                          borderRadius: '10px',
                          border: '1.5px solid',
                          borderColor: formData.paymentMethod === 'bank' ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                          backgroundColor: formData.paymentMethod === 'bank' ? '#FAF8F5' : '#FFFFFF',
                          overflow: 'hidden'
                        }}>
                          <div
                            onClick={() => handleTogglePaymentMethod('bank')}
                            className="payment-option-label"
                          >
                            <div className="payment-option-info">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={formData.paymentMethod === 'bank'}
                                onChange={() => handleTogglePaymentMethod('bank')}
                                className="payment-option-radio"
                              />
                              <div className="payment-option-text">
                                <strong className="payment-option-title">
                                  Direct Studio Bank Wire
                                </strong>
                                <span className="payment-option-subtitle">
                                  Barclays studio transfer with reference
                                </span>
                              </div>
                            </div>
                            <div className="payment-badge-container">
                              <Building2 size={16} color="#8C8074" style={{ flexShrink: 0 }} />
                            </div>
                          </div>

                          {formData.paymentMethod === 'bank' && (
                            <div style={{
                              padding: '16px',
                              borderTop: '1px solid var(--color-border-light)',
                              backgroundColor: '#FAF7F2',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '12px'
                            }}>
                              <span style={{ display: 'block', fontWeight: 700, color: 'var(--color-deep-espresso)', fontSize: '12.5px' }}>
                                House of Nina UK Studio Bank Details:
                              </span>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                                <div style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Bank</span>
                                  <strong style={{ fontSize: '12px', color: 'var(--color-deep-espresso)' }}>Monzo Bank</strong>
                                </div>
                                <div style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Sort Code</span>
                                  <strong style={{ fontSize: '12px', color: 'var(--color-deep-espresso)', letterSpacing: '0.05em' }}>04-00-05</strong>
                                </div>
                                <div style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Account No.</span>
                                  <strong style={{ fontSize: '12px', color: 'var(--color-deep-espresso)', letterSpacing: '0.05em' }}>71990144</strong>
                                </div>
                                <div style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Beneficiary</span>
                                  <strong style={{ fontSize: '12px', color: 'var(--color-deep-espresso)' }}>HOUSEOFNINA LTD</strong>
                                </div>
                                <div style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--color-border)', gridColumn: '1 / -1' }}>
                                  <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.04em' }}>IBAN (International / UK)</span>
                                  <strong style={{ fontSize: '12px', color: 'var(--color-deep-espresso)', letterSpacing: '0.05em' }}>GB23 MONZ 0400 0571 9901 44</strong>
                                </div>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                                <div>
                                  <div style={formLabelStyle}>
                                    Sender Account Holder Name
                                  </div>
                                  <input
                                    type="text"
                                    value={bankWireData.accountHolder}
                                    onChange={(e) => setBankWireData(prev => ({ ...prev, accountHolder: e.target.value }))}
                                    placeholder="Account holder name"
                                    style={standardInputStyle}
                                  />
                                </div>

                                <div>
                                  <div style={formLabelStyle}>
                                    Transfer Reference Note
                                  </div>
                                  <input
                                    type="text"
                                    value={bankWireData.referenceNote}
                                    onChange={(e) => setBankWireData(prev => ({ ...prev, referenceNote: e.target.value }))}
                                    placeholder="Payment reference (e.g. HN-1234)"
                                    style={standardInputStyle}
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handlePlaceOrder(null, 'bank')}
                                disabled={isSubmitting}
                                style={{
                                  height: '44px',
                                  backgroundColor: 'var(--color-deep-espresso)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '8px',
                                  fontSize: '13px',
                                  fontWeight: 600,
                                  cursor: isSubmitting ? 'not-allowed' : 'pointer'
                                }}
                              >
                                Confirm Bank Wire Booking ({formatPrice(total)})
                              </button>

                              <span style={{ display: 'block', fontSize: '10.5px', color: '#8C8074', fontStyle: 'italic' }}>
                                *Hair is dispatched upon transfer receipt. Your invoice and reference will be generated on placement.
                              </span>
                            </div>
                          )}
                        </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`checkout-modal-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose}>
      <div
        className="checkout-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Secure Luxury Checkout"
        style={{ maxWidth: '980px', position: 'relative' }}
      >
        {/* STICKY TOP HEADER PINNED WITH CLOSE BUTTON & ICON STEP PROGRESS */}
        <div className="checkout-modal-header">
          <div className="checkout-header-branding">
            <span className="checkout-brand-title">
              House of Nina
            </span>
          </div>

          {/* Luxury Compact Icon Step Indicator (Never Crowds House of Nina on Mobile) */}
          <div className="checkout-step-icons">
            <button
              type="button"
              onClick={() => setCheckoutStep(1)}
              className={`checkout-step-icon-btn ${checkoutStep === 1 ? 'active' : 'completed'}`}
              title="Delivery Details"
              aria-label="Delivery Details"
            >
              {checkoutStep > 1 ? <Check size={13} strokeWidth={2.5} /> : <Truck size={14} />}
              <span className="step-icon-label">Delivery</span>
            </button>

            <div className="checkout-step-icon-line" />

            <button
              type="button"
              onClick={() => setCheckoutStep(2)}
              className={`checkout-step-icon-btn ${checkoutStep === 2 ? 'active' : ''}`}
              title="Payment & Review"
              aria-label="Payment & Review"
            >
              <CreditCard size={14} />
              <span className="step-icon-label">Payment</span>
            </button>
          </div>

          {/* Close Button Pinned at Top Right */}
          <div className="checkout-header-actions">
            <button
              type="button"
              className="checkout-close-btn"
              onClick={onClose}
              aria-label="Close checkout"
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* SCROLLABLE CHECKOUT BODY */}
        <div className="checkout-content-container" style={{ position: 'relative', zIndex: 1 }}>


          <div className="checkout-grid-layout">

            {/* Left Column: Form Details based on Step */}
            <div className="checkout-form-column" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

              {stepError && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 14px',
                  backgroundColor: '#FDF2F2',
                  border: '1px solid #F8B4B4',
                  borderRadius: '10px',
                  color: '#9B1C1C',
                  fontSize: '12px',
                  fontWeight: 500
                }}>
                  <AlertCircle size={16} flexShrink={0} />
                  <span>{stepError}</span>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════════
                      LOCATION-FIRST PROGRESSIVE DISCLOSURE
                      ══════════════════════════════════════════════════════════ */}
              {checkoutStep === 1 && (
                <>
                  <div className="checkout-location-card">
                    <div style={{ marginBottom: '8px' }}>
                      <span className="checkout-card-eyebrow" style={cardEyebrowStyle}>
                        Delivery Destination
                      </span>
                      <h2 className="checkout-card-title" style={cardTitleStyle}>
                        Where are we sending your order?
                      </h2>
                      <p style={{ margin: '4px 0 0', fontSize: '11.5px', color: '#685C50', lineHeight: 1.4, fontFamily: 'var(--font-sans)' }}>
                        Select your destination for shipping speeds and payment options.
                      </p>
                    </div>

                    {/* Chevron Dropdown Selector (Default: United Kingdom) */}
                    <div style={{ position: 'relative', width: '100%', marginTop: '14px' }}>
                      <button
                        type="button"
                        onClick={() => setIsCountryDropdownOpen(prev => !prev)}
                        style={{
                          width: '100%',
                          minHeight: '48px',
                          padding: '10px 14px',
                          backgroundColor: '#FFFFFF',
                          borderRadius: '10px',
                          border: '1.5px solid var(--color-border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          gap: '12px',
                          boxSizing: 'border-box',
                          transition: 'all 0.2s ease',
                          textAlign: 'left'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <span style={{ fontSize: '22px', lineHeight: 1 }} role="img" aria-label={currentDestination?.name || 'United Kingdom'}>
                            {currentDestination?.flag || '🇬🇧'}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ fontSize: '13.5px', color: 'var(--color-deep-espresso)', display: 'block', lineHeight: 1.2 }}>
                              {currentDestination?.name || 'United Kingdom'}
                            </strong>
                            <span style={{ fontSize: '11px', color: '#8C8074' }}>
                              {currentDestination?.region || 'United Kingdom'} • Currency: {currentDestination?.currency || 'GBP'}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, color: 'var(--color-deep-espresso)' }}>
                          {isCountryDropdownOpen ? (
                            <ChevronUp size={16} strokeWidth={2.2} />
                          ) : (
                            <ChevronDown size={16} strokeWidth={2.2} />
                          )}
                        </div>
                      </button>

                      {/* Dropdown Options Drawer */}
                      {isCountryDropdownOpen && (
                        <div style={{
                          position: 'absolute',
                          top: 'calc(100% + 6px)',
                          left: 0,
                          right: 0,
                          zIndex: 60,
                          maxHeight: '260px',
                          overflowY: 'auto',
                          borderRadius: '10px',
                          border: '1px solid var(--color-border)',
                          backgroundColor: '#FFFFFF',
                          boxShadow: '0 10px 32px rgba(26, 20, 18, 0.14)',
                          display: 'flex',
                          flexDirection: 'column',
                          padding: '6px'
                        }}>
                          {SUPPORTED_DESTINATIONS.map(dest => {
                            const isSelected = (selectedCountryCode || 'GB') === dest.code;
                            return (
                              <button
                                key={dest.code}
                                type="button"
                                onClick={() => handleSelectCountry(dest.code)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '10px 12px',
                                  borderRadius: '7px',
                                  backgroundColor: isSelected ? '#FAF5EB' : 'transparent',
                                  border: 'none',
                                  textAlign: 'left',
                                  cursor: 'pointer',
                                  gap: '10px',
                                  transition: 'background 0.15s ease'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <span style={{ fontSize: '18px' }}>{dest.flag}</span>
                                  <div>
                                    <strong style={{ fontSize: '12.5px', color: 'var(--color-deep-espresso)', display: 'block' }}>
                                      {dest.name}
                                    </strong>
                                    <span style={{ fontSize: '10.5px', color: '#8C8074' }}>
                                      {dest.region} • Currency: {dest.currency}
                                    </span>
                                  </div>
                                </div>
                                {isSelected && (
                                  <Check size={14} color="var(--color-deep-espresso)" strokeWidth={2.5} />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact, Delivery Address, and Shipping */}
                  {currentDestination && (
                    <div className="checkout-revealed-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* STEP 2: CONTACT INFORMATION AND ADDRESS */}
                      <div style={{ backgroundColor: '#FFFFFF', padding: '16px 18px', borderRadius: '14px', border: '1px solid var(--color-border)', boxSizing: 'border-box' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '6px' }}>
                          <div>
                            <span className="checkout-card-eyebrow" style={cardEyebrowStyle}>
                              Contact &amp; Delivery
                            </span>
                            <h3 className="checkout-card-title" style={cardTitleStyle}>
                              Recipient &amp; Delivery Address
                            </h3>
                          </div>
                        </div>

                        {/* Contact Fields: Email & Phone */}
                        <div className="checkout-row-2" style={{ marginBottom: '14px' }}>
                            <div>
                              <label style={formLabelStyle}>
                                Email Address <span style={{ color: '#C53030' }}>*</span>
                              </label>
                              <input
                                ref={emailInputRef}
                                type="email"
                                name="email"
                                autoComplete="email"
                                id="checkout-email"
                                value={formData.email}
                                onChange={(e) => handleChange('email', e.target.value)}
                                onBlur={() => setTouchedFields(prev => ({ ...prev, email: true }))}
                                placeholder="Email address (e.g. you@example.com)"
                                required
                                aria-invalid={Boolean(fieldErrors.email && (touchedFields.email || hasAttemptedStep1))}
                                aria-describedby={fieldErrors.email && (touchedFields.email || hasAttemptedStep1) ? 'err-email' : undefined}
                                style={{
                                  ...standardInputStyle,
                                  borderColor: fieldErrors.email && (touchedFields.email || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                  backgroundColor: fieldErrors.email && (touchedFields.email || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                }}
                              />
                              {fieldErrors.email && (touchedFields.email || hasAttemptedStep1) && (
                                <span id="err-email" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                  <AlertCircle size={11} /> {fieldErrors.email}
                                </span>
                              )}
                            </div>

                            <div>
                              <label style={formLabelStyle}>
                                Phone Number <span style={{ color: '#C53030' }}>*</span>
                              </label>
                              <input
                                ref={phoneInputRef}
                                type="tel"
                                name="tel"
                                autoComplete="tel"
                                id="checkout-tel"
                                value={formData.phone}
                                onChange={(e) => handleChange('phone', e.target.value)}
                                onBlur={() => setTouchedFields(prev => ({ ...prev, phone: true }))}
                                placeholder={currentDestination.phonePlaceholder || "Phone number"}
                                required
                                aria-invalid={Boolean(fieldErrors.phone && (touchedFields.phone || hasAttemptedStep1))}
                                aria-describedby={fieldErrors.phone && (touchedFields.phone || hasAttemptedStep1) ? 'err-phone' : undefined}
                                style={{
                                  ...standardInputStyle,
                                  borderColor: fieldErrors.phone && (touchedFields.phone || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                  backgroundColor: fieldErrors.phone && (touchedFields.phone || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                }}
                              />
                            {fieldErrors.phone && (touchedFields.phone || hasAttemptedStep1) && (
                              <span id="err-phone" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                <AlertCircle size={11} /> {fieldErrors.phone}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Saved Address Chips for this country */}
                        {matchingSavedAddresses.length > 0 && (
                          <div style={{ marginBottom: '16px' }}>
                            <span style={{ ...formLabelStyle, display: 'block', marginBottom: '8px' }}>
                              Saved Addresses
                            </span>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {matchingSavedAddresses.map((addr) => {
                                const isSelected = selectedAddressId === addr.id;
                                let IconComponent = Home;
                                if (addr.label.toLowerCase().includes('work')) IconComponent = Briefcase;
                                if (addr.label.toLowerCase().includes('gift')) IconComponent = Gift;

                                return (
                                  <button
                                    key={addr.id}
                                    type="button"
                                    onClick={() => handleSelectSavedAddress(addr)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      padding: '6px 14px',
                                      borderRadius: '20px',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      border: '1.5px solid',
                                      borderColor: isSelected ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                                      backgroundColor: isSelected ? 'var(--color-deep-espresso)' : '#FAF8F5',
                                      color: isSelected ? '#FFFFFF' : 'var(--color-deep-espresso)',
                                      transition: 'all 0.2s ease'
                                    }}
                                  >
                                    <IconComponent size={12} />
                                    <span>{addr.label}</span>
                                    {isSelected && <Check size={11} />}
                                  </button>
                                );
                              })}

                              <button
                                type="button"
                                onClick={handleSelectNewAddress}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '6px 12px',
                                  borderRadius: '20px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  border: '1.5px dashed',
                                  borderColor: selectedAddressId === 'new' ? 'var(--color-gold-dark)' : 'var(--color-border)',
                                  backgroundColor: selectedAddressId === 'new' ? '#FAF5EB' : '#FFFFFF',
                                  color: selectedAddressId === 'new' ? 'var(--color-gold-dark)' : '#685C50'
                                }}
                              >
                                <Plus size={12} />
                                <span>Custom Address</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Active Saved Address Summary Box (when not manually editing) */}
                        {!isEditingAddress && activeSaved && activeSaved.countryCode === selectedCountryCode && (
                          <div style={{
                            padding: '14px',
                            backgroundColor: '#FAF8F5',
                            borderRadius: '10px',
                            border: '1px solid var(--color-border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '10px',
                            marginBottom: '10px'
                          }}>
                            <div>
                              <strong style={{ fontSize: '13px', color: 'var(--color-deep-espresso)', display: 'block', marginBottom: '2px' }}>
                                {formData.fullName} • {activeSaved.label}
                              </strong>
                              <span style={{ fontSize: '12px', color: '#685C50', display: 'block' }}>
                                {formData.address}, {formData.city}{formData.state ? `, ${formData.state}` : ''} {formData.postalCode}
                              </span>
                              <span style={{ fontSize: '11.5px', color: '#8C8074', display: 'block', marginTop: '2px' }}>
                                {formData.phone}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsEditingAddress(true)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--color-gold-dark)',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                padding: '4px 6px',
                                textDecoration: 'underline'
                              }}
                            >
                              Edit
                            </button>
                          </div>
                        )}

                        {/* Address Input Fields */}
                        {(isEditingAddress || !activeSaved || activeSaved.countryCode !== selectedCountryCode || selectedAddressId === 'new') && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

                            {/* UK Postcode Finder (Instant auto-population for UK customers) */}
                            {selectedCountryCode === 'GB' && (
                              <div style={{
                                padding: '12px 14px',
                                backgroundColor: '#FAF8F5',
                                borderRadius: '10px',
                                border: '1px solid var(--color-border)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <label style={{ ...formLabelStyle, marginBottom: 0, display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <MapPin size={12} color="var(--color-gold-dark)" />
                                    <span>UK Postcode Finder</span>
                                  </label>
                                  <span style={{ fontSize: '10.5px', color: '#8C8074' }}>
                                    Fast Auto-Fill
                                  </span>
                                </div>

                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <input
                                    type="text"
                                    value={postcodeSearchQuery}
                                    onChange={(e) => setPostcodeSearchQuery(e.target.value.toUpperCase())}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleUkPostcodeLookup();
                                      }
                                    }}
                                    placeholder="Postcode (e.g. W1B 3AG)"
                                    autoComplete="postal-code"
                                    style={{
                                      ...standardInputStyle,
                                      textTransform: 'uppercase',
                                      letterSpacing: '0.05em',
                                      flex: 1
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleUkPostcodeLookup()}
                                    disabled={isPostcodeLoading}
                                    style={{
                                      height: '38px',
                                      padding: '0 16px',
                                      backgroundColor: 'var(--color-deep-espresso)',
                                      color: '#FFFFFF',
                                      border: 'none',
                                      borderRadius: '8px',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: isPostcodeLoading ? 'not-allowed' : 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      whiteSpace: 'nowrap',
                                      flexShrink: 0
                                    }}
                                  >
                                    {isPostcodeLoading ? (
                                      <>
                                        <Loader2 size={12} className="spinning" />
                                        <span>Finding...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Search size={12} />
                                        <span>Find Address</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {postcodeLookupMessage && (
                                  <div style={{
                                    fontSize: '11px',
                                    color: postcodeLookupMessage.type === 'success' ? '#1E6B37' : '#9B1C1C',
                                    backgroundColor: postcodeLookupMessage.type === 'success' ? '#F0FDF4' : '#FEF2F2',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: `1px solid ${postcodeLookupMessage.type === 'success' ? '#BBF7D0' : '#FECACA'}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                  }}>
                                    {postcodeLookupMessage.type === 'success' ? (
                                      <CheckCircle2 size={12} />
                                    ) : (
                                      <AlertCircle size={12} />
                                    )}
                                    <span>{postcodeLookupMessage.text}</span>
                                  </div>
                                )}
                              </div>
                            )}

                            <div>
                              <label style={formLabelStyle}>
                                Recipient Full Name <span style={{ color: '#C53030' }}>*</span>
                              </label>
                              <input
                                ref={fullNameInputRef}
                                type="text"
                                name="name"
                                autoComplete="name"
                                id="checkout-fullName"
                                value={formData.fullName}
                                onChange={(e) => handleChange('fullName', e.target.value)}
                                onBlur={() => setTouchedFields(prev => ({ ...prev, fullName: true }))}
                                placeholder="Full name"
                                required
                                aria-invalid={Boolean(fieldErrors.fullName && (touchedFields.fullName || hasAttemptedStep1))}
                                aria-describedby={fieldErrors.fullName && (touchedFields.fullName || hasAttemptedStep1) ? 'err-fullName' : undefined}
                                style={{
                                  ...standardInputStyle,
                                  borderColor: fieldErrors.fullName && (touchedFields.fullName || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                  backgroundColor: fieldErrors.fullName && (touchedFields.fullName || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                }}
                              />
                              {fieldErrors.fullName && (touchedFields.fullName || hasAttemptedStep1) && (
                                <span id="err-fullName" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                  <AlertCircle size={11} /> {fieldErrors.fullName}
                                </span>
                              )}
                            </div>

                            <div>
                              <label style={formLabelStyle}>
                                Street Address &amp; Suite / Apt <span style={{ color: '#C53030' }}>*</span>
                              </label>
                              <input
                                ref={addressInputRef}
                                type="text"
                                name="address"
                                autoComplete="street-address"
                                id="checkout-street-address"
                                value={formData.address}
                                onChange={(e) => handleChange('address', e.target.value)}
                                onBlur={() => setTouchedFields(prev => ({ ...prev, address: true }))}
                                placeholder="Street address, building, apartment"
                                required
                                aria-invalid={Boolean(fieldErrors.address && (touchedFields.address || hasAttemptedStep1))}
                                aria-describedby={fieldErrors.address && (touchedFields.address || hasAttemptedStep1) ? 'err-address' : undefined}
                                style={{
                                  ...standardInputStyle,
                                  borderColor: fieldErrors.address && (touchedFields.address || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                  backgroundColor: fieldErrors.address && (touchedFields.address || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                }}
                              />
                              {fieldErrors.address && (touchedFields.address || hasAttemptedStep1) && (
                                <span id="err-address" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                  <AlertCircle size={11} /> {fieldErrors.address}
                                </span>
                              )}
                            </div>

                            <div className="checkout-row-3">
                              <div>
                                <label style={formLabelStyle}>
                                  City / Town <span style={{ color: '#C53030' }}>*</span>
                                </label>
                                <input
                                  ref={cityInputRef}
                                  type="text"
                                  name="city"
                                  autoComplete="address-level2"
                                  id="checkout-city"
                                  value={formData.city}
                                  onChange={(e) => handleChange('city', e.target.value)}
                                  onBlur={() => setTouchedFields(prev => ({ ...prev, city: true }))}
                                  placeholder="City / town"
                                  required
                                  aria-invalid={Boolean(fieldErrors.city && (touchedFields.city || hasAttemptedStep1))}
                                  aria-describedby={fieldErrors.city && (touchedFields.city || hasAttemptedStep1) ? 'err-city' : undefined}
                                  style={{
                                    ...standardInputStyle,
                                    borderColor: fieldErrors.city && (touchedFields.city || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                    backgroundColor: fieldErrors.city && (touchedFields.city || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                  }}
                                />
                                {fieldErrors.city && (touchedFields.city || hasAttemptedStep1) && (
                                  <span id="err-city" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                    <AlertCircle size={11} /> {fieldErrors.city}
                                  </span>
                                )}
                              </div>

                              <div>
                                <label style={formLabelStyle}>
                                  {currentDestination.stateLabel} {currentDestination.stateRequired && <span style={{ color: '#C53030' }}>*</span>}
                                </label>
                                <input
                                  ref={stateInputRef}
                                  type="text"
                                  name="state"
                                  autoComplete="address-level1"
                                  id="checkout-state"
                                  value={formData.state}
                                  onChange={(e) => handleChange('state', e.target.value)}
                                  onBlur={() => setTouchedFields(prev => ({ ...prev, state: true }))}
                                  placeholder={currentDestination.statePlaceholder || 'e.g. Region / county'}
                                  required={currentDestination.stateRequired}
                                  aria-invalid={Boolean(fieldErrors.state && (touchedFields.state || hasAttemptedStep1))}
                                  aria-describedby={fieldErrors.state && (touchedFields.state || hasAttemptedStep1) ? 'err-state' : undefined}
                                  style={{
                                    ...standardInputStyle,
                                    borderColor: fieldErrors.state && (touchedFields.state || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                    backgroundColor: fieldErrors.state && (touchedFields.state || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                  }}
                                />
                                {fieldErrors.state && (touchedFields.state || hasAttemptedStep1) && (
                                  <span id="err-state" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                    <AlertCircle size={11} /> {fieldErrors.state}
                                  </span>
                                )}
                              </div>

                              <div>
                                <label style={formLabelStyle}>
                                  {currentDestination.postalCodeLabel} {currentDestination.postalCodeRequired && <span style={{ color: '#C53030' }}>*</span>}
                                </label>
                                <input
                                  ref={postalCodeInputRef}
                                  type="text"
                                  name="postal-code"
                                  autoComplete="postal-code"
                                  id="checkout-postalCode"
                                  value={formData.postalCode}
                                  onChange={(e) => handleChange('postalCode', e.target.value)}
                                  onBlur={() => setTouchedFields(prev => ({ ...prev, postalCode: true }))}
                                  placeholder={currentDestination.postalCodePlaceholder || 'e.g. Postal code'}
                                  required={currentDestination.postalCodeRequired}
                                  aria-invalid={Boolean(fieldErrors.postalCode && (touchedFields.postalCode || hasAttemptedStep1))}
                                  aria-describedby={fieldErrors.postalCode && (touchedFields.postalCode || hasAttemptedStep1) ? 'err-postalCode' : undefined}
                                  style={{
                                    ...standardInputStyle,
                                    borderColor: fieldErrors.postalCode && (touchedFields.postalCode || hasAttemptedStep1) ? '#C53030' : 'var(--color-border)',
                                    backgroundColor: fieldErrors.postalCode && (touchedFields.postalCode || hasAttemptedStep1) ? '#FFFDFD' : '#FFFFFF'
                                  }}
                                />
                                {fieldErrors.postalCode && (touchedFields.postalCode || hasAttemptedStep1) && (
                                  <span id="err-postalCode" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#9B1C1C', marginTop: '3px', fontWeight: 500 }} role="alert">
                                    <AlertCircle size={11} /> {fieldErrors.postalCode}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Save Address As prompt (clean, e-commerce standard, NO "client book" wording) */}
                            <div style={{
                              marginTop: '8px',
                              paddingTop: '10px',
                              borderTop: '1px dashed var(--color-border)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '8px'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '11px', color: 'var(--color-deep-espresso)', fontWeight: 600 }}>
                                  Save address as:
                                </span>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  {['Home', 'Work', 'Gift', 'Other'].map(lbl => (
                                    <button
                                      key={lbl}
                                      type="button"
                                      onClick={() => setSaveAsLabel(lbl)}
                                      style={{
                                        padding: '3px 8px',
                                        borderRadius: '4px',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                        border: '1px solid',
                                        borderColor: saveAsLabel === lbl ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                                        backgroundColor: saveAsLabel === lbl ? 'var(--color-deep-espresso)' : '#FFFFFF',
                                        color: saveAsLabel === lbl ? '#FFFFFF' : '#685C50',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease'
                                      }}
                                    >
                                      {lbl}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={handleSaveAddressToBook}
                                style={{
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  backgroundColor: 'var(--color-gold-dark)',
                                  color: '#FFFFFF',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  border: 'none',
                                  cursor: 'pointer'
                                }}
                              >
                                Save Address
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* STEP 3: DELIVERY OPTIONS (Progressively revealed once address is complete) */}
                      <div style={{
                        backgroundColor: '#FFFFFF',
                        padding: '16px 18px',
                        borderRadius: '14px',
                        border: '1px solid var(--color-border)',
                        boxSizing: 'border-box'
                      }}>
                        <div style={{ marginBottom: '12px' }}>
                          <span className="checkout-card-eyebrow" style={cardEyebrowStyle}>
                            Courier &amp; Delivery Speed
                          </span>
                          <h3
                            className="checkout-card-title checkout-available-delivery-title"
                            style={{
                              ...cardTitleStyle,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            Available Delivery to {getAbbreviatedCountryName(currentDestination)}
                          </h3>
                        </div>

                        {!isContactAndAddressValid ? (
                          <div style={{
                            padding: '14px',
                            borderRadius: '8px',
                            backgroundColor: '#FAF8F5',
                            border: '1px dashed var(--color-border)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            color: '#685C50',
                            fontSize: '12px'
                          }}>
                            <Truck size={16} color="#8C8074" flexShrink={0} />
                            <span>
                              Complete your recipient name and delivery address above to reveal available courier speeds.
                            </span>
                          </div>
                        ) : availableShippingOptions.length === 0 ? (
                          <div style={{
                            padding: '14px 16px',
                            backgroundColor: '#FEF2F2',
                            border: '1.5px solid #F87171',
                            borderRadius: '10px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <AlertCircle size={16} color="#DC2626" flexShrink={0} />
                              <strong style={{ fontSize: '12.5px', color: '#991B1B' }}>
                                No Courier Methods Available
                              </strong>
                            </div>
                            <p style={{ margin: 0, fontSize: '11.5px', color: '#7F1D1D', lineHeight: 1.45 }}>
                              Courier delivery cannot currently be calculated for the address entered. Please verify your postal code or select another destination country.
                            </p>
                            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsRetryingShipping(true);
                                  setTimeout(() => setIsRetryingShipping(false), 500);
                                }}
                                style={{
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  backgroundColor: '#DC2626',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                {isRetryingShipping ? 'Recalculating...' : 'Retry Rates'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsCountryDropdownOpen(true)}
                                style={{
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  backgroundColor: '#FFFFFF',
                                  color: '#7F1D1D',
                                  border: '1px solid #FCA5A5',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Change Destination
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {availableShippingOptions.map((opt) => {
                              const isSelected = formData.deliveryMethod === opt.id;
                              const optCost = Math.round(opt.priceGbp * rate);
                              const isFree = optCost === 0;

                              return (
                                <div
                                  key={opt.id}
                                  onClick={() => handleChange('deliveryMethod', opt.id)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '12px 14px',
                                    borderRadius: '10px',
                                    border: '1.5px solid',
                                    borderColor: isSelected ? 'var(--color-deep-espresso)' : 'var(--color-border)',
                                    backgroundColor: isSelected ? '#FAF8F5' : '#FFFFFF',
                                    cursor: 'pointer',
                                    boxSizing: 'border-box',
                                    width: '100%',
                                    minHeight: '58px',
                                    gap: '12px',
                                    transition: 'all 0.2s ease'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 auto' }}>
                                    <input
                                      type="radio"
                                      name="deliveryMethod"
                                      checked={isSelected}
                                      onChange={() => { }}
                                      style={{ accentColor: 'var(--color-deep-espresso)', width: '16px', height: '16px', margin: 0, flexShrink: 0, cursor: 'pointer' }}
                                    />
                                    <div style={{ minWidth: 0 }}>
                                      <strong style={{ display: 'block', fontSize: '13px', color: 'var(--color-deep-espresso)' }}>
                                        {opt.name}
                                      </strong>
                                      <span style={{ fontSize: '11.5px', color: '#8C8074' }}>
                                        {opt.timeframe}
                                      </span>
                                    </div>
                                  </div>
                                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: isFree ? '#2E7D32' : 'var(--color-deep-espresso)', flexShrink: 0 }}>
                                    {isFree ? 'Free' : formatPrice(optCost)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Inline Error for Delivery Method if missing after continue attempt */}
                        {fieldErrors.deliveryMethod && (touchedFields.deliveryMethod || hasAttemptedStep1) && (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            color: '#C53030',
                            fontSize: '12px',
                            marginTop: '8px',
                            fontWeight: 500
                          }}>
                            <AlertCircle size={13} />
                            <span>{fieldErrors.deliveryMethod}</span>
                          </div>
                        )}
                      </div>

                      {/* isSubmitting ? 'Please wait...' : 'Continue to Payment' Button - Clickable to trigger inline validation immediately */}
                      <button
                        type="button"
                        onClick={handleProceedToPayment}
                        disabled={isSubmitting}
                        className="btn-primary-editorial checkout-step1-desktop-continue"
                        style={{
                          width: '100%',
                          minHeight: '52px',
                          height: '52px',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          padding: '14px 20px',
                          fontSize: '14px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          opacity: 1
                        }}
                      >
                        <span>{isSubmitting ? 'Please wait...' : 'Continue to Payment'}</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* ══════════════════════════════════════════════════════════
                      STEP 2: PAYMENT METHOD & AUTHORIZATION
                      ══════════════════════════════════════════════════════════ */}
              {checkoutStep === 2 && (
                <>
                  {/* PAYMENT ERROR RECOVERY BANNER (RESILIENT EXCEPTION STATE) */}
                  {paymentError && (
                    <div style={{
                      backgroundColor: '#FEF2F2',
                      border: '1.5px solid #F87171',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      marginBottom: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      boxShadow: '0 4px 14px rgba(220, 38, 38, 0.08)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                        <div style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          backgroundColor: '#FEE2E2',
                          color: '#DC2626',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <AlertCircle size={16} />
                        </div>
                        <div>
                          <strong style={{ fontSize: '13px', color: '#991B1B', display: 'block', lineHeight: 1.3 }}>
                            {paymentError.title}
                          </strong>
                          <p style={{ margin: '3px 0 0', fontSize: '11.5px', color: '#7F1D1D', lineHeight: 1.45 }}>
                            {paymentError.message}
                          </p>
                          {paymentError.actionableAdvice && (
                            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#5F1717', fontWeight: 500 }}>
                              💡 {paymentError.actionableAdvice}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Clear Action Recovery Buttons */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px', borderTop: '1px solid #FECACA' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentError(null);
                            setPaymentState('idle');
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            backgroundColor: '#DC2626',
                            color: '#FFFFFF',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Try Payment Again
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPaymentError(null);
                            setPaymentState('idle');
                            handleChange('paymentMethod', '');
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            backgroundColor: '#FFFFFF',
                            color: '#7F1D1D',
                            border: '1px solid #FCA5A5',
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Choose Another Payment Method
                        </button>

                        <button
                          type="button"
                          onClick={() => setCheckoutStep(1)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            backgroundColor: 'transparent',
                            color: '#7F1D1D',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: 600,
                            textDecoration: 'underline',
                            cursor: 'pointer'
                          }}
                        >
                          Review Delivery Details
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active Delivery Summary Banner */}
                  <div style={{
                    padding: '12px 16px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    boxSizing: 'border-box'
                  }}>
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <span style={cardEyebrowStyle}>
                        Delivering To {currentDestination ? `${currentDestination.flag} ${currentDestination.name}` : ''}
                      </span>
                      <strong style={{ display: 'block', fontSize: '13px', color: 'var(--color-deep-espresso)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'var(--font-sans)', marginTop: '2px' }}>
                        {formData.fullName} • {formData.address}, {formData.city}{formData.state ? `, ${formData.state}` : ''} {formData.postalCode}
                      </strong>
                      <span style={{ fontSize: '11.5px', color: '#2E7D32', fontWeight: 500, display: 'block', marginTop: '2px', fontFamily: 'var(--font-sans)' }}>
                        {selectedShippingOption
                          ? `${selectedShippingOption.name} (${selectedShippingOption.priceGbp === 0 ? 'Free' : formatPrice(shippingCost)})`
                          : 'Free Delivery'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCheckoutStep(1)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-gold-dark)',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        flexShrink: 0,
                        fontFamily: 'var(--font-sans)'
                      }}
                    >
                      Change
                    </button>
                  </div>

                  {/* EXPRESS CHECKOUT CARD (WARM GOLD-ISH ATELIER LUXURY BOX) */}
                  <div className="checkout-express-wrapper" style={{
                    background: 'linear-gradient(135deg, #FAF4E8 0%, #F5ECDB 100%)',
                    border: '1.5px solid rgba(197, 160, 89, 0.45)',
                    borderRadius: '14px',
                    padding: '12px 16px',
                    boxSizing: 'border-box',
                    boxShadow: '0 4px 16px rgba(197, 160, 89, 0.10)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                      <span className="checkout-express-tag">
                        Express Checkout
                      </span>
                    </div>

                    <div className="checkout-express-buttons-row">
                      <button
                        type="button"
                        onClick={() => handleExpressPay('apple_pay')}
                        className="checkout-express-btn apple-pay-btn"
                        title="Apple Pay"
                        aria-label="Express checkout with Apple Pay"
                        id="btn-express-apple-pay"
                        disabled={isSubmitting}
                      >
                        <ApplePayLogo height={18} color="#FFFFFF" className="apple-pay-icon" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExpressPay('google_pay')}
                        className="checkout-express-btn google-pay-btn"
                        title="Google Pay"
                        aria-label="Express checkout with Google Pay"
                        id="btn-express-google-pay"
                        disabled={isSubmitting}
                      >
                        <GooglePayLogo height={16} color="#3C4043" className="google-pay-icon" />
                      </button>
                    </div>
                  </div>

                  {/* STANDARD PAYMENT SELECTION CARD (SEPARATE DEDICATED CARD WITH UNIFIED SPACING) */}
                  <div style={{
                    backgroundColor: '#FFFFFF',
                    padding: '16px 18px',
                    borderRadius: '14px',
                    border: '1px solid var(--color-border)',
                    boxSizing: 'border-box'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span className="checkout-card-eyebrow" style={cardEyebrowStyle}>
                          Payment Selection
                        </span>
                        <h3 className="checkout-card-title" style={cardTitleStyle}>
                          Select Payment Method
                        </h3>
                      </div>
                    </div>

                    {/* Recommended / Initial Eligible Methods */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {initialMethods.map(methodId => renderPaymentOption(methodId))}
                    </div>

                    {/* Expandable "More payment options" row for remaining eligible methods */}
                    {remainingMethods.length > 0 && (
                      <div style={{ marginTop: '12px' }}>
                        <button
                          type="button"
                          onClick={() => setShowMorePaymentOptions(prev => !prev)}
                          className="btn-more-payment-options"
                          aria-expanded={showMorePaymentOptions}
                          id="btn-more-payment-options"
                        >
                          <span>{showMorePaymentOptions ? 'Fewer payment options' : 'More payment options'}</span>
                          {showMorePaymentOptions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        {showMorePaymentOptions && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                            {remainingMethods.map(methodId => renderPaymentOption(methodId))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Step 2 Action Buttons */}
                  <div className="checkout-step2-actions">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep(1)}
                      className="checkout-btn-back"
                    >
                      <ArrowLeft size={15} />
                      <span>Back to Delivery</span>
                    </button>

                    <button
                      type="button"
                      className="checkout-btn-submit"
                      onClick={handlePlaceOrder}
                      disabled={isSubmitting || cartItems.length === 0}
                    >
                      {isSubmitting ? (
                        <span style={{ whiteSpace: 'nowrap' }}>Processing Payment...</span>
                      ) : (
                        <>
                          <Lock size={15} style={{ flexShrink: 0 }} />
                          <span style={{ whiteSpace: 'nowrap' }}>
                            Authorize Payment • {formatPrice(total)}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                </>
              )}


            </div>

            {/* Right Column: Order Summary Card (Sticky) */}
            <div className="checkout-summary-column">
              <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid var(--color-border)',
                padding: '22px',
                position: 'sticky',
                top: '20px',
                boxShadow: '0 8px 24px rgba(36, 28, 25, 0.04)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div>
                    <span style={cardEyebrowStyle}>
                      Order Review
                    </span>
                    <h3 style={cardTitleStyle}>
                      Order Summary ({cartItems.length})
                    </h3>
                  </div>
                  {onOpenCart && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCart();
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '11.5px',
                        color: 'var(--color-gold-dark)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Edit3 size={12} /> Edit Bag
                    </button>
                  )}
                </div>

                {/* Items Scroll List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '220px', overflowY: 'auto', marginBottom: '16px', paddingRight: '4px', width: '100%', boxSizing: 'border-box' }}>
                  {cartItems.map((item, idx) => (
                    <div key={item.cartId || idx} style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '48px', height: '58px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0, backgroundColor: '#FAF7F2' }}
                      />
                      <div style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden' }}>
                        <h4 style={{ fontSize: '12.5px', margin: 0, fontWeight: 600, color: 'var(--color-deep-espresso)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </h4>
                        <span style={{ fontSize: '11px', color: '#8C8074' }}>
                          Qty: {item.quantity || 1} • {item.selectedLength || 'Standard'}
                        </span>
                        {getItemCustomizationSummary(item) && (
                          <span style={{ display: 'block', fontSize: '10px', color: '#8C8074', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={getItemCustomizationText(item)}>
                            {getItemCustomizationSummary(item)}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-deep-espresso)', flexShrink: 0 }}>
                        {formatPrice((item.price * (item.quantity || 1)) * rate)}
                      </span>
                    </div>
                  ))}
                </div>

                {checkoutData.selectedGift && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-deep-espresso)', marginBottom: '10px', padding: '8px 10px', borderRadius: '8px', backgroundColor: '#FAF7F1', border: '1px solid rgba(197, 160, 89, 0.3)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Gift size={13} color="var(--color-gold-dark)" />
                      <span><strong>Complimentary Gift:</strong> {checkoutData.selectedGift}</span>
                    </span>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#1E7E34' }}>FREE</span>
                  </div>
                )}

                {checkoutData.orderNote && (
                  <div style={{ fontSize: '10.5px', color: '#685C50', lineHeight: 1.4, marginBottom: '12px', padding: '8px 10px', borderRadius: '8px', backgroundColor: '#FAF7F2' }}>
                    <strong>Your note:</strong> {checkoutData.orderNote}
                  </div>
                )}

                {/* Financial Breakdown */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', borderTop: '1px solid var(--color-border-light)', paddingTop: '14px', width: '100%', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#685C50', width: '100%', boxSizing: 'border-box' }}>
                    <span>Subtotal</span>
                    <strong style={{ color: 'var(--color-deep-espresso)' }}>{formatPrice(subtotal)}</strong>
                  </div>

                  {discount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#1E7E34', width: '100%', boxSizing: 'border-box' }}>
                      <span>Discount ({checkoutData.promoCode})</span>
                      <strong>−{formatPrice(discount)}</strong>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#685C50', width: '100%', boxSizing: 'border-box' }}>
                    <span>Delivery</span>
                    <strong style={{ color: !selectedCountryCode ? '#8C8074' : (shippingCost === 0 ? '#1E7E34' : 'var(--color-deep-espresso)') }}>
                      {!selectedCountryCode
                        ? 'Select destination'
                        : (!formData.deliveryMethod
                          ? 'Select courier speed'
                          : (shippingCost === 0 ? 'Free' : formatPrice(shippingCost))
                        )
                      }
                    </strong>
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginTop: '10px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--color-border)',
                    width: '100%',
                    boxSizing: 'border-box',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <div>
                      <strong style={{ fontSize: '15px', color: 'var(--color-deep-espresso)', fontFamily: 'var(--font-display)', display: 'block' }}>
                        Total Due
                      </strong>
                      <span style={{ fontSize: '10.5px', color: '#8C8074' }}>
                        {selectedCountryCode === 'GB'
                          ? 'Includes UK VAT (20%)'
                          : 'Excludes local customs & import duties'
                        }
                      </span>
                    </div>
                    <strong style={{ fontSize: '22px', color: 'var(--color-deep-espresso)', fontFamily: 'var(--font-display)' }}>
                      {formatPrice(total)}
                    </strong>
                  </div>
                </div>

                {/* Desktop Contextual Step CTA on Right Column (Hidden on mobile to avoid duplicate buttons) */}
                <div className="checkout-summary-cta">
                  {checkoutStep === 1 ? (
                    <button
                      type="button"
                      className="btn-primary-editorial"
                      onClick={handleProceedToPayment}
                      style={{
                        width: '100%',
                        minHeight: '52px',
                        height: '52px',
                        marginTop: '18px',
                        padding: '14px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        fontSize: '14px',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        opacity: 1
                      }}
                    >
                      <span>{isSubmitting ? 'Please wait...' : 'Continue to Payment'}</span>
                      <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="checkout-btn-submit"
                      onClick={handlePlaceOrder}
                      disabled={isSubmitting || cartItems.length === 0}
                      style={{
                        width: '100%',
                        minHeight: '52px',
                        height: '52px',
                        marginTop: '18px',
                        padding: '14px 20px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 700
                      }}
                    >
                      {isSubmitting ? (
                        <span style={{ whiteSpace: 'nowrap' }}>Processing Payment...</span>
                      ) : (
                        <>
                          <Lock size={15} style={{ flexShrink: 0 }} />
                          <span style={{ whiteSpace: 'nowrap' }}>
                            Authorize Payment • {formatPrice(total)}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>

              </div>
            </div>

          </div>

        </div>

        {/* MOBILE STICKY DELIVERY BAR (STICKY ON MOBILE IN STEP 1 WHILE REST SCROLLS) */}
        {checkoutStep === 1 && (
          <div className="checkout-mobile-sticky-delivery-bar">
            {/* UPWARD-EXPANDING ORDER SUMMARY DROPDOWN */}
            {isMobileSummaryExpanded && (
              <div className="checkout-mobile-sticky-summary-dropdown">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
                  {cartItems.map((item, idx) => (
                    <div key={item.cartId || idx} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <img
                          src={item.image}
                          alt={item.name}
                          style={{ width: '40px', height: '48px', objectFit: 'cover', borderRadius: '6px', backgroundColor: '#FAF7F2' }}
                        />
                        <span style={{
                          position: 'absolute',
                          top: '-5px',
                          right: '-5px',
                          backgroundColor: 'var(--color-deep-espresso)',
                          color: '#FFFFFF',
                          fontSize: '9px',
                          fontWeight: 700,
                          width: '16px',
                          height: '16px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {item.quantity || 1}
                        </span>
                      </div>
                      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                        <h4 style={{ fontSize: '12px', margin: 0, fontWeight: 600, color: 'var(--color-deep-espresso)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </h4>
                        <span style={{ fontSize: '10.5px', color: '#8C8074' }}>
                          {item.selectedLength || 'Standard'} {item.selectedLace ? `• ${item.selectedLace}` : ''}
                        </span>
                        {getItemCustomizationSummary(item) && (
                          <span style={{ display: 'block', fontSize: '9.5px', color: '#8C8074', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={getItemCustomizationText(item)}>
                            {getItemCustomizationSummary(item)}
                          </span>
                        )}
                      </div>
                      <strong style={{ fontSize: '12px', color: 'var(--color-deep-espresso)', flexShrink: 0 }}>
                        {formatPrice((item.price * (item.quantity || 1)) * rate)}
                      </strong>
                    </div>
                  ))}
                </div>

                  {checkoutData.selectedGift && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--color-deep-espresso)', padding: '6px 8px', borderRadius: '6px', backgroundColor: '#FAF7F1' }}>
                      <span><strong>Complimentary Gift:</strong> {checkoutData.selectedGift}</span>
                      <span style={{ fontWeight: 700, color: '#1E7E34' }}>FREE</span>
                    </div>
                  )}

                  {checkoutData.orderNote && (
                    <div style={{ fontSize: '10px', color: '#685C50', lineHeight: 1.4 }}>
                      <strong>Your note:</strong> {checkoutData.orderNote}
                    </div>
                  )}

                  <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#685C50' }}>
                      <span>Subtotal</span>
                      <strong>{formatPrice(subtotal)}</strong>
                    </div>
                    {discount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#1E7E34' }}>
                        <span>Discount ({checkoutData.promoCode})</span>
                        <strong>−{formatPrice(discount)}</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#685C50' }}>
                      <span>Delivery</span>
                      <strong>{shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--color-deep-espresso)', borderTop: '1px solid var(--color-border)', paddingTop: '8px', marginTop: '4px' }}>
                      <strong>Total Due</strong>
                      <strong style={{ fontSize: '16px', fontFamily: 'var(--font-display)' }}>{formatPrice(total)}</strong>
                    </div>
                  </div>
              </div>
            )}

            {/* STICKY ACCORDION TOGGLE BUTTON */}
            <button
              type="button"
              onClick={() => setIsMobileSummaryExpanded(prev => !prev)}
              className="checkout-mobile-sticky-summary-toggle"
              aria-expanded={isMobileSummaryExpanded}
              id="checkout-mobile-summary-toggle"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '6px',
                  backgroundColor: '#FAF5EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-gold-dark)',
                  flexShrink: 0
                }}>
                  <ShoppingBag size={13} />
                </div>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-deep-espresso)', fontFamily: 'var(--font-sans)' }}>
                  {isMobileSummaryExpanded ? 'Hide order summary' : `Show order summary (${cartItems.length})`}
                </span>
                {isMobileSummaryExpanded ? <ChevronDown size={14} color="#8C8074" /> : <ChevronUp size={14} color="#8C8074" />}
              </div>

              <strong style={{ fontSize: '14.5px', color: 'var(--color-deep-espresso)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                {formatPrice(total)}
              </strong>
            </button>

            {/* STICKY CONTINUE TO PAYMENT BUTTON - ALWAYS CLICKABLE FOR INLINE VALIDATION */}
            <button
              type="button"
              onClick={handleProceedToPayment}
              className="checkout-btn-submit checkout-sticky-submit-btn"
              id="checkout-mobile-sticky-continue-button"
              style={{
                cursor: 'pointer',
                opacity: 1
              }}
            >
              <span>{isSubmitting ? 'Please wait...' : 'Continue to Payment'}</span>
              <ArrowRight size={15} style={{ flexShrink: 0 }} />
            </button>
          </div>
        )}

        {/* MOBILE STICKY PAYMENT & BACK BAR (STICKY ON MOBILE WHILE REST SCROLLS) */}
        {checkoutStep === 2 && (
          <div className="checkout-mobile-sticky-pay-bar">
            <button
              type="button"
              className="checkout-btn-submit checkout-sticky-submit-btn"
              onClick={handlePlaceOrder}
              disabled={isSubmitting || cartItems.length === 0}
              id="checkout-mobile-sticky-pay-button"
            >
              {isSubmitting ? (
                <span style={{ whiteSpace: 'nowrap' }}>Processing Payment...</span>
              ) : (
                <>
                  <Lock size={15} style={{ flexShrink: 0 }} />
                  <span style={{ whiteSpace: 'nowrap' }}>
                    Authorize Payment • {formatPrice(total)}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCheckoutStep(1)}
              className="checkout-btn-back checkout-sticky-back-btn"
              id="checkout-mobile-sticky-back-button"
            >
              <ArrowLeft size={14} style={{ flexShrink: 0 }} />
              <span>Back to Delivery</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginTop: '4px', fontSize: '10.5px', color: '#8C8074' }}>
              <span>14-day statutory returns • </span>
              <button
                type="button"
                onClick={() => setShowReturnsModal(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--color-gold-dark)',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  cursor: 'pointer'
                }}
              >
                Returns policy
              </button>
            </div>
          </div>
        )}

        {/* AUTHENTIC EXPRESS CHECKOUT MODAL SHEET (1-CLICK DISPATCH) */}
        {threeDSChallenge && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(20, 16, 14, 0.78)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}>
            <div style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '440px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
              border: '1px solid var(--color-border)',
              textAlign: 'center'
            }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                <div style={{
                  padding: '6px 14px',
                  borderRadius: '6px',
                  backgroundColor: '#00395D',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '12px',
                  letterSpacing: '0.04em'
                }}>
                  {threeDSChallenge.bankName} • 3D SECURE
                </div>
              </div>

              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#16110F', margin: '0 0 6px' }}>
                Confirm Transaction with Your Bank
              </h3>
              <p style={{ fontSize: '12px', color: '#685C50', margin: '0 0 16px', lineHeight: 1.45 }}>
                To protect your purchase at House of Nina, please authorize the charge of <strong>{threeDSChallenge.amount}</strong> on your card ending in <strong>•••• {threeDSChallenge.last4}</strong>.
              </p>

              <div style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '10px',
                padding: '12px 14px',
                border: '1px solid #E2E8F0',
                marginBottom: '18px',
                fontSize: '11px',
                textAlign: 'left'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ color: '#64748B' }}>Merchant:</span>
                  <strong>House of Nina</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ color: '#64748B' }}>Amount:</span>
                  <strong>{threeDSChallenge.amount}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Authentication:</span>
                  <span style={{ color: '#0369A1', fontWeight: 600 }}>SMS / Banking App Push</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleComplete3DS}
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '8px',
                    backgroundColor: '#0369A1',
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Approve &amp; Complete Payment
                </button>

                <button
                  type="button"
                  onClick={handleCancel3DS}
                  style={{
                    width: '100%',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    color: '#64748B',
                    border: 'none',
                    fontSize: '11.5px',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  Cancel &amp; return to checkout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* INLINE RETURNS POLICY MODAL */}
        {showReturnsModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 12, 11, 0.72)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px'
            }}
            onClick={() => setShowReturnsModal(false)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '18px',
                maxWidth: '520px',
                width: '100%',
                padding: '26px 24px',
                boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
                border: '1px solid var(--color-border)',
                position: 'relative'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-gold-dark)', fontWeight: 700 }}>
                    Client Assurance &amp; Hygiene Standards
                  </span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', margin: '3px 0 0', color: 'var(--color-deep-espresso)' }}>
                    Returns &amp; Exchange Policy
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReturnsModal(false)}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    backgroundColor: '#FAF8F5',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--color-deep-espresso)'
                  }}
                  aria-label="Close returns policy"
                >
                  <X size={15} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px', color: '#685C50', lineHeight: 1.55 }}>
                <div style={{ padding: '12px 14px', backgroundColor: '#FAF8F5', borderRadius: '10px', border: '1px solid #E8DBD0' }}>
                  <strong style={{ color: 'var(--color-deep-espresso)', display: 'block', marginBottom: '2px' }}>
                    ✨ 14-Day Statutory Return Period
                  </strong>
                  <span>
                    You have 14 days from physical delivery to inspect your bespoke wig unit or silk styling accessories.
                  </span>
                </div>

                <div>
                  <strong style={{ color: 'var(--color-deep-espresso)', display: 'block', marginBottom: '3px' }}>
                    Hygiene &amp; Tamper Guarantee:
                  </strong>
                  <span>
                    For hygiene protection and statutory public health compliance, returns and size exchanges are accepted provided the lace is uncut, security tags remain fastened, and the hair has not been worn, washed, or altered.
                  </span>
                </div>

                <div>
                  <strong style={{ color: 'var(--color-deep-espresso)', display: 'block', marginBottom: '3px' }}>
                    Swift Reimbursement:
                  </strong>
                  <span>
                    Reimbursement is credited back to your original payment method (Card, Klarna, or Bank) within 14 working days of atelier receipt.
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#8C8074' }}>
                  <ShieldCheck size={14} color="#2E7D32" />
                  <span>Direct Concierge: orders@houseofnina.co.uk</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowReturnsModal(false)}
                  className="btn-primary-editorial"
                  style={{ flex: 1, height: '44px', justifyContent: 'center', fontSize: '13px' }}
                >
                  Return to Checkout
                </button>
                {onOpenLegal && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowReturnsModal(false);
                      onOpenLegal('shipping');
                    }}
                    style={{
                      padding: '0 16px',
                      height: '44px',
                      backgroundColor: '#FAF8F5',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      color: 'var(--color-deep-espresso)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Full Legal Document
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
