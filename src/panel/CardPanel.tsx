import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Modal,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { __callp } from './../callapi';
import { object_mn } from '../global';
import { TreePanel } from './TreePanel';

export interface CardRecord {
  id: string | number;
  root_menu?: string;
  label?: string;
  [key: string]: any;
}

export type CardMenuAction = 'Module Map' | 'Open' | 'Dashboard';

export interface CardPanelProps {
  noofcards?: number;
  objectid: string;
  recordid?: string;
  cardBackgroundColor?: string;
  onCardPress?: (record: CardRecord, index: number) => void;
  onMenuSelect?: (action: CardMenuAction, record: CardRecord, index: number) => void;
}

// Configurable constant for card background color
export const DEFAULT_CARD_BACKGROUND = '#FFFFFF';

const MENU_OPTIONS: CardMenuAction[] = ['Module Map', 'Open', 'Dashboard'];

// Curated palette of harmonious, low-saturation soft border colors
// Provides distinct visual differentiation per card while maintaining visual comfort
const SOFT_BORDER_PALETTE: string[] = [
  '#93C5FD', // Soft Sky Blue
  '#86EFAC', // Soft Mint Green
  '#FCD34D', // Soft Warm Amber
  '#C4B5FD', // Soft Lavender
  '#FDA4AF', // Soft Rose
  '#5EEAD4', // Soft Teal
  '#FDBA74', // Soft Peach
  '#A5B4FC', // Soft Periwinkle
  '#67E8F9', // Soft Cyan
  '#D8B4FE', // Soft Orchid
  '#BEF264', // Soft Lime
  '#F9A8D4', // Soft Pink
];

const MOBILE_BREAKPOINT = 768;
const CONTAINER_PADDING = 16;
const CARD_GAP = 14;

interface AnimatedBorderCardProps {
  item: CardRecord;
  idx: number;
  displayIndex: number;
  borderColor: string;
  cardWidth: number;
  cardBackgroundColor: string;
  onSelectCard: (record: CardRecord, index: number) => void;
}

const AnimatedBorderCard: React.FC<AnimatedBorderCardProps> = ({
  item,
  idx,
  displayIndex,
  borderColor,
  cardWidth,
  cardBackgroundColor,
  onSelectCard,
}) => {
  const [hovered, setHovered] = useState<boolean>(false);
  const orbitAnim = useRef(new Animated.Value(0)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (hovered) {
      orbitAnim.setValue(0);
      const animation = Animated.loop(
        Animated.timing(orbitAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.linear,
          useNativeDriver: false,
        })
      );
      loopRef.current = animation;
      animation.start();
    } else {
      if (loopRef.current) {
        loopRef.current.stop();
        loopRef.current = null;
      }
      orbitAnim.setValue(0);
    }

    return () => {
      if (loopRef.current) {
        loopRef.current.stop();
        loopRef.current = null;
      }
    };
  }, [hovered, orbitAnim]);

  // Orbiting indicator moves smoothly around the card perimeter on hover
  const orbitLeft = orbitAnim.interpolate({
    inputRange: [0, 0.42, 0.5, 0.92, 1],
    outputRange: ['4%', '92%', '96%', '4%', '4%'],
  });

  const orbitTop = orbitAnim.interpolate({
    inputRange: [0, 0.42, 0.5, 0.92, 1],
    outputRange: [2, 2, '94%', '94%', 2],
  });

  const ringRotate = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const hoverHandlers: any = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
  };

  return (
    <View
      {...hoverHandlers}
      style={[
        styles.cardOuterSlot,
        {
          width: cardWidth,
        },
      ]}
    >
      {/* Circling accent ring & perimeter tracer active during mouse over */}
      {hovered && (
        <View pointerEvents="none" style={styles.orbitOverlay}>
          <Animated.View
            style={[
              styles.circlingHalo,
              {
                borderColor,
                transform: [{ rotate: ringRotate }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.orbitingDot,
              {
                backgroundColor: borderColor,
                left: orbitLeft,
                top: orbitTop,
              },
            ]}
          />
        </View>
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onSelectCard(item, idx)}
        style={[
          styles.card,
          {
            width: '100%',
            backgroundColor: cardBackgroundColor,
            borderColor,
            borderWidth: hovered ? 2 : 1.5,
          },
        ]}
      >
        {/* Card Body: Line 1, Line 2 (label), Line 3 */}
        <View style={styles.linesWrapper}>
          {/* Line 1 */}
          <View style={styles.lineSlot}>
            <Text style={styles.line1Text}>{item.line1 ?? ''}</Text>
          </View>

          {/* Line 2: Mapped to record label */}
          <View style={styles.lineSlot}>
            <Text style={styles.line2Text}>{item.label ?? ''}</Text>
          </View>

          {/* Line 3 */}
          <View style={styles.lineSlot}>
            <Text style={styles.line3Text}>{item.line3 ?? ''}</Text>
          </View>
        </View>

        {/* Bottom-right Index */}
        <View style={styles.footerRow}>
          <Text style={styles.indexText}>{displayIndex}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

export const CardPanel: React.FC<CardPanelProps> = ({
  noofcards = 4,
  objectid,
  recordid = '',
  cardBackgroundColor = DEFAULT_CARD_BACKGROUND,
  onCardPress,
  onMenuSelect,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [records, setRecords] = useState<CardRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<{
    record: CardRecord;
    index: number;
  } | null>(null);
  const [moduleMapTarget, setModuleMapTarget] = useState<{
    objectid: string;
    recordid: string;
    label?: string;
  } | null>(null);

  const handleLayout = useCallback((event: any) => {
    const measuredWidth = event?.nativeEvent?.layout?.width;
    if (typeof measuredWidth === 'number' && measuredWidth > 0) {
      setContainerWidth((prev) =>
        Math.abs(prev - measuredWidth) > 0.5 ? measuredWidth : prev
      );
    }
  }, []);

  // Measure the actual rendered parent/container width (accounting for sidebars/shells)
  // Fallback to windowWidth before first onLayout measurement completes
  const effectiveWidth = containerWidth > 0 ? containerWidth : windowWidth;

  const isMobile = windowWidth < MOBILE_BREAKPOINT;
  const columnsPerRow = isMobile
    ? 2
    : Math.max(1, Math.floor(Number(noofcards) || 1));

  // Compute responsive card width dynamically from the actual container width
  const availableWidth = Math.max(0, effectiveWidth - CONTAINER_PADDING * 2);
  const totalGapWidth = CARD_GAP * Math.max(0, columnsPerRow - 1);
  const cardWidth =
    columnsPerRow > 0
      ? Math.max(60, Math.floor((availableWidth - totalGapWidth) / columnsPerRow))
      : availableWidth;

  // Exact row width matching the cards + gaps inside the container
  const rowContentWidth =
    cardWidth * columnsPerRow + CARD_GAP * Math.max(0, columnsPerRow - 1);

  const fetchCardRecords = useCallback(async () => {
    if (!objectid) {
      setRecords([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const endpoint = '/api/query-object';
      const payload = {
        objectid,
        whereClause: [],
        filterColumns: ['id', 'root_menu', 'label'],
      };

      const data = await __callp(payload, endpoint);
      const fetchedRecords = Array.isArray(data?.data) ? data.data : [];
      setRecords(fetchedRecords);
    } catch (err: any) {
      setError(err?.message || 'Failed to load card records.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [objectid, recordid]);

  useEffect(() => {
    fetchCardRecords();
  }, [fetchCardRecords]);

  const getSoftBorderColor = (index: number): string => {
    return SOFT_BORDER_PALETTE[index % SOFT_BORDER_PALETTE.length];
  };

  const handleSelectCard = useCallback(
    (record: CardRecord, index: number) => {
      setSelectedCard({ record, index });
      if (onCardPress) {
        onCardPress(record, index);
      }
    },
    [onCardPress]
  );

  const handleCloseModal = useCallback(() => {
    setSelectedCard(null);
  }, []);

  const handleCloseModuleMap = useCallback(() => {
    setModuleMapTarget(null);
  }, []);

  const handleMenuActionPress = useCallback(
    (action: CardMenuAction) => {
      if (!selectedCard) return;
      const { record, index } = selectedCard;
      setSelectedCard(null);

      if (action === 'Module Map') {
        setModuleMapTarget({
          objectid: String(object_mn ?? ''),
          recordid: String(record.root_menu ?? ''),
          label: record.label,
        });
      }

      if (onMenuSelect) {
        onMenuSelect(action, record, index);
      }
    },
    [selectedCard, onMenuSelect]
  );

  if (loading) {
    return (
      <View style={styles.outerWrapper} onLayout={handleLayout}>
        <View style={styles.centerStateContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.stateText}>Loading cards...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.outerWrapper} onLayout={handleLayout}>
        <View style={styles.centerStateContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  if (!records.length) {
    return (
      <View style={styles.outerWrapper} onLayout={handleLayout}>
        <View style={styles.centerStateContainer}>
          <Text style={styles.stateText}>No records available.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.outerWrapper} onLayout={handleLayout}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View
          style={[
            styles.gridContainer,
            {
              width: rowContentWidth > 0 ? rowContentWidth : '100%',
              maxWidth: '100%',
              gap: CARD_GAP,
            },
          ]}
        >
          {records.map((item, idx) => {
            const borderColor = getSoftBorderColor(idx);
            const displayIndex = idx + 1;

            return (
              <AnimatedBorderCard
                key={String(item.id ?? idx)}
                item={item}
                idx={idx}
                displayIndex={displayIndex}
                borderColor={borderColor}
                cardWidth={cardWidth}
                cardBackgroundColor={cardBackgroundColor}
                onSelectCard={handleSelectCard}
              />
            );
          })}
        </View>
      </ScrollView>

      {/* Centered Pop-up Menu Modal */}
      <Modal
        visible={Boolean(selectedCard)}
        transparent
        animationType="fade"
        onRequestClose={handleCloseModal}
      >
        <Pressable style={styles.modalBackdrop} onPress={handleCloseModal}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                {selectedCard?.record.label || 'Card Actions'}
              </Text>
              {selectedCard?.record.root_menu ? (
                <Text style={styles.modalSubtitle}>
                </Text>
              ) : null}
            </View>

            <View style={styles.menuList}>
              {MENU_OPTIONS.map((menuLabel) => (
                <TouchableOpacity
                  key={menuLabel}
                  activeOpacity={0.75}
                  style={styles.menuItemButton}
                  onPress={() => handleMenuActionPress(menuLabel)}
                >
                  <Text style={styles.menuItemText}>{menuLabel}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.modalCancelButton}
              onPress={handleCloseModal}
            >
              <Text style={styles.modalCancelText}>Close</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Top-Layer Module Map Modal rendering TreePanel at full browser/screen dimensions */}
      <Modal
        visible={Boolean(moduleMapTarget)}
        transparent
        animationType="fade"
        onRequestClose={handleCloseModuleMap}
      >
        <View
          style={[
            styles.moduleMapBackdrop,
            {
              width: windowWidth,
              height: windowHeight,
            },
          ]}
        >
          <View
            style={[
              styles.moduleMapContainer,
              {
                width: windowWidth,
                height: windowHeight,
              },
            ]}
          >
            <View style={styles.moduleMapBody}>
              {moduleMapTarget ? (
                <TreePanel
                  objectid={moduleMapTarget.objectid}
                  recordid={moduleMapTarget.recordid}
                  onClose = {handleCloseModuleMap}
                />
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  scrollContainer: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: CONTAINER_PADDING,
    paddingVertical: 16,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    alignSelf: 'center',
  },
  cardOuterSlot: {
    position: 'relative',
  },
  orbitOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
  circlingHalo: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 23,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    opacity: 0.75,
  },
  orbitingDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: -5,
    marginTop: -5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.5,
    paddingTop: 22,
    paddingBottom: 14,
    paddingHorizontal: 16,
    minHeight: 190,
    justifyContent: 'space-between',
    // Subtle elevation & shadow for clean modern depth on white/light surfaces
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  linesWrapper: {
    flex: 1,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    gap: 10,
  },
  lineSlot: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 22,
  },
  line1Text: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    flexWrap: 'wrap',
  },
  line2Text: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    lineHeight: 22,
    flexWrap: 'wrap',
  },
  line3Text: {
    fontSize: 13,
    fontWeight: '400',
    color: '#475569',
    textAlign: 'center',
    flexWrap: 'wrap',
  },
  footerRow: {
    width: '100%',
    alignItems: 'flex-end',
    marginTop: 10,
    paddingRight: 4,
  },
  indexText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  centerStateContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateText: {
    marginTop: 8,
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
  },
  // Centered Modal Pop-up Menu Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  modalSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  menuList: {
    gap: 10,
  },
  menuItemButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  modalCancelButton: {
    marginTop: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  // Full-Viewport Module Map Overlay Container
  moduleMapBackdrop: {
    backgroundColor: '#FFFFFF',
    zIndex: 9999,
  },
  moduleMapContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    zIndex: 10000,
  },
  moduleMapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  moduleMapTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginRight: 12,
  },
  moduleMapCloseBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  moduleMapCloseText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  moduleMapBody: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
});

export default CardPanel;