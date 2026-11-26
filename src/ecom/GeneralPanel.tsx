import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface GeneralPanelProps {
  title?: string;
  onClose?: () => void;
  onExpand?: () => void;
  children?: React.ReactNode;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  footerContent?: React.ReactNode;
}

export const GeneralPanel: React.FC<GeneralPanelProps> = ({
  title = 'Panel title',
  onClose,
  onExpand,
  children,
  leftContent,
  rightContent,
  footerContent,
}) => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;

  // Default both side boxes to collapsed
  const [isLeftCollapsed, setIsLeftCollapsed] = useState<boolean>(true);
  const [isRightCollapsed, setIsRightCollapsed] = useState<boolean>(true);

  const toggleLeftBox = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsLeftCollapsed(prev => !prev);
  };

  const toggleRightBox = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsRightCollapsed(prev => !prev);
  };

  // Desktop dimension: 4/5 (80%) of screen size. Mobile dimension: size of device screen (100%).
  const panelWidth = isDesktop ? width * 0.8 : width;
  const panelHeight = isDesktop ? height * 0.8 : height;

  return (
    <View style={styles.overlay}>
      <View
        style={[
          styles.panelContainer,
          {
            width: panelWidth,
            height: panelHeight,
            borderRadius: isDesktop ? 8 : 0,
          },
        ]}
      >
        {/* HEADER BOX */}
        <View style={styles.headerBox}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={onExpand}
            accessibilityLabel="Expand Panel"
            accessibilityRole="button"
          >
            <Text style={styles.iconText}>⤢</Text>
          </TouchableOpacity>

          <Text style={styles.panelTitle} numberOfLines={1}>
            {title}
          </Text>

          <TouchableOpacity
            style={styles.headerButton}
            onPress={onClose}
            accessibilityLabel="Close Panel"
            accessibilityRole="button"
          >
            <Text style={styles.iconText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* MIDDLE BODY GRID */}
        <View style={styles.bodyGrid}>
          {/* LEFT BOX */}
          <View
            style={[
              styles.sideBox,
              styles.leftBox,
              isLeftCollapsed ? styles.collapsedBox : styles.expandedBox,
            ]}
          >
            <TouchableOpacity onPress={toggleLeftBox} style={styles.collapseToggleBtn}>
              <Text style={styles.toggleText}>{isLeftCollapsed ? '▶' : '◀'}</Text>
            </TouchableOpacity>
            {!isLeftCollapsed && (
              <View style={styles.sideBoxInner}>
                {leftContent || <Text style={styles.placeholderText}>left box</Text>}
              </View>
            )}
          </View>

          {/* CONTENT BOX */}
          <View style={styles.contentBox}>
            {children || <Text style={styles.contentPlaceholderText}>Content Box</Text>}
          </View>

          {/* RIGHT BOX */}
          <View
            style={[
              styles.sideBox,
              styles.rightBox,
              isRightCollapsed ? styles.collapsedBox : styles.expandedBox,
            ]}
          >
            <TouchableOpacity onPress={toggleRightBox} style={styles.collapseToggleBtn}>
              <Text style={styles.toggleText}>{isRightCollapsed ? '◀' : '▶'}</Text>
            </TouchableOpacity>
            {!isRightCollapsed && (
              <View style={styles.sideBoxInner}>
                {rightContent || <Text style={styles.placeholderText}>right box</Text>}
              </View>
            )}
          </View>
        </View>

        {/* FOOTER BOX */}
        <View style={styles.footerBox}>
          {footerContent || <Text style={styles.footerPlaceholderText}>&copy;amgreat.id</Text>}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
  },
  panelContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 0, // 0px border specification
    overflow: 'hidden',
    flexDirection: 'column',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  headerBox: {
    height: 44,
    borderBottomWidth: 0, // 0px border specification
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
  },
  headerButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0, // 0px border specification
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  iconText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#334155',
  },
  panelTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
    flex: 1,
  },
  bodyGrid: {
    flex: 1,
    flexDirection: 'row',
  },
  sideBox: {
    borderWidth: 0, // 0px border specification
    backgroundColor: '#FAFAFA',
    overflow: 'hidden',
    position: 'relative',
  },
  leftBox: {
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  rightBox: {
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  collapsedBox: {
    width: 2, // Slimmer collapsed specification (2px)
  },
  expandedBox: {
    width: 200,
  },
  sideBoxInner: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collapseToggleBtn: {
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E2E8F0',
    borderBottomWidth: 0, // 0px border specification
  },
  toggleText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#475569',
  },
  contentBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  contentPlaceholderText: {
    fontSize: 16,
    color: '#334155',
  },
  placeholderText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  footerBox: {
    height: 36,
    borderTopWidth: 0, // 0px border specification
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  footerPlaceholderText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
  },
});