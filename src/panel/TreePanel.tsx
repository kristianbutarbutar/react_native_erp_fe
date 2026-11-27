import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { __callp } from './../callapi';

export interface TreeNodeRecord {
  id: string | number;
  pid?: string | number | null;
  label?: string;
  formid?: string | number | null;
  [key: string]: any;
}

export interface TreeBranchNode extends TreeNodeRecord {
  children: TreeBranchNode[];
}

export interface TreePanelProps {
  objectid: string;
  recordid: string;
  subtitle?: string;
  onClose?: () => void;
  onToggleCollapse?: (collapsed: boolean) => void;
  onNodePress?: (node: TreeBranchNode, level: 'parent' | 'child' | 'grandchild') => void;
}

const QUERY_ENDPOINT = '/api/query-object';
const FILTER_COLUMNS = ['id', 'pid', 'label', 'formid'];
const MOBILE_BREAKPOINT = 768;

export const TreePanel: React.FC<TreePanelProps> = ({
  objectid,
  recordid,
  subtitle,
  onClose,
  onToggleCollapse,
  onNodePress,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [parentNode, setParentNode] = useState<TreeNodeRecord | null>(null);
  const [childBranches, setChildBranches] = useState<TreeBranchNode[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [closed, setClosed] = useState<boolean>(false);

  const isMobile = windowWidth < MOBILE_BREAKPOINT;
  const effectiveWidth = containerWidth > 0 ? containerWidth : windowWidth;

  const handleLayout = useCallback((event: any) => {
    const measuredWidth = event?.nativeEvent?.layout?.width;
    if (typeof measuredWidth === 'number' && measuredWidth > 0) {
      setContainerWidth((prev) =>
        Math.abs(prev - measuredWidth) > 0.5 ? measuredWidth : prev
      );
    }
  }, []);

  // Fetch children of a given node ID using /api/query-object
  const getChild = useCallback(
    async (targetId: string | number): Promise<TreeNodeRecord[]> => {
      const payload = {
        objectid,
        whereClause: [{ col_name: 'pid', value: targetId }],
        filterColumns: FILTER_COLUMNS,
      };

      const childData = await __callp(payload, QUERY_ENDPOINT);
      if (Array.isArray(childData?.data)) {
        return childData.data;
      }
      if (childData?.data && typeof childData.data === 'object') {
        return [childData.data];
      }
      return [];
    },
    [objectid]
  );

  // Load parent, children, and grandchildren on mount or when props change
  const loadTreeData = useCallback(async () => {
    if (!objectid || !recordid) {
      setParentNode(null);
      setChildBranches([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const parentPayload = {
        objectid,
        whereClause: [{ col_name: 'id', value: recordid }],
        filterColumns: FILTER_COLUMNS,
      };

      const data = await __callp(parentPayload, QUERY_ENDPOINT);
      const parentRows: TreeNodeRecord[] = Array.isArray(data?.data)
        ? data.data
        : data?.data
        ? [data.data]
        : [];

      const rootParent = parentRows[0] ?? null;
      setParentNode(rootParent);

      if (!rootParent) {
        setChildBranches([]);
        return;
      }

      const rawChildren = await getChild(rootParent.id);

      // For each child record, fetch its children (grandchildren) the same way
      const builtBranches: TreeBranchNode[] = await Promise.all(
        rawChildren.map(async (childItem, index) => {
          const childKeyId = childItem.id ?? index;
          const grandChildRows = await getChild(childKeyId);

          const grandChildren: TreeBranchNode[] = grandChildRows.map((gc) => ({
            ...gc,
            children: [],
          }));

          return {
            ...childItem,
            children: grandChildren,
          };
        })
      );

      setChildBranches(builtBranches);
    } catch (err: any) {
      setError(err?.message || 'Failed to load tree hierarchy.');
      setParentNode(null);
      setChildBranches([]);
    } finally {
      setLoading(false);
    }
  }, [objectid, recordid, getChild]);

  useEffect(() => {
    loadTreeData();
    //console.log("objectid >>> ", objectid);
    //console.log("recordid >>> ", recordid);
  }, [loadTreeData]);

  const handleCollapsePress = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      if (onToggleCollapse) {
        onToggleCollapse(next);
      }
      return next;
    });
  }, [onToggleCollapse]);

  const handleClosePress = useCallback(() => {
    setClosed(true);
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  if (closed) {
    return null;
  }

  const branchConnectorWidth = isMobile ? 16 : 24;
  const grandConnectorWidth = isMobile ? 16 : 24;
  const nodeBoxMaxWidth = isMobile ? 130 : 185;
  const minTreeCanvasWidth = isMobile
    ? Math.max(effectiveWidth - 24, 520)
    : Math.max(effectiveWidth - 32, 760);

  const parentLabel = parentNode?.label || String(parentNode?.id ?? 'Parent Label');
  const modalSubtitle =
    subtitle ??
    (parentNode
      ? `Module Map — ${parentLabel}`
      : 'Module Map');

  const renderTopBar = () => (
    <View style={styles.topBar}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleCollapsePress}
        style={styles.topIconButton}
        accessibilityLabel={collapsed ? 'Expand panel' : 'Collapse panel'}
      >
        <Text style={styles.topIconText}>{collapsed ? '⤢' : '⤡'}</Text>
      </TouchableOpacity>

      <View style={styles.topSubtitleCenter}>
        <Text style={styles.modalSubtitle} numberOfLines={1}>
          {modalSubtitle}
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleClosePress}
        style={styles.topIconButton}
        accessibilityLabel="Close panel"
      >
        <Text style={styles.topIconText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.outerContainer} onLayout={handleLayout}>
        {renderTopBar()}
        {!collapsed && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            contentContainerStyle={styles.horizontalScrollContent}
          >
            <ScrollView
              showsVerticalScrollIndicator
              contentContainerStyle={styles.verticalScrollContent}
            >
              <View style={styles.stateBox}>
                <ActivityIndicator size="large" color="#2563EB" />
                <Text style={styles.stateText}>Loading tree...</Text>
              </View>
            </ScrollView>
          </ScrollView>
        )}
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.outerContainer} onLayout={handleLayout}>
        {renderTopBar()}
        {!collapsed && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            contentContainerStyle={styles.horizontalScrollContent}
          >
            <ScrollView
              showsVerticalScrollIndicator
              contentContainerStyle={styles.verticalScrollContent}
            >
              <View style={styles.stateBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            </ScrollView>
          </ScrollView>
        )}
      </View>
    );
  }

  if (!parentNode) {
    return (
      <View style={styles.outerContainer} onLayout={handleLayout}>
        {renderTopBar()}
        {!collapsed && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            contentContainerStyle={styles.horizontalScrollContent}
          >
            <ScrollView
              showsVerticalScrollIndicator
              contentContainerStyle={styles.verticalScrollContent}
            >
              <View style={styles.stateBox}>
                <Text style={styles.stateText}>No tree record found.</Text>
              </View>
            </ScrollView>
          </ScrollView>
        )}
      </View>
    );
  }

  return (
    <View style={styles.outerContainer} onLayout={handleLayout}>
      {renderTopBar()}
      {!collapsed && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          style={styles.horizontalScrollView}
          contentContainerStyle={styles.horizontalScrollContent}
        >
          <ScrollView
            showsVerticalScrollIndicator
            style={styles.verticalScrollView}
            contentContainerStyle={styles.verticalScrollContent}
          >
            <View
              style={[
                styles.treeCanvas,
                {
                  minWidth: minTreeCanvasWidth,
                  maxWidth: Math.max(minTreeCanvasWidth, effectiveWidth - 24),
                },
              ]}
            >
              {/* Left Column: Parent Label with outbound connector */}
              <View style={styles.parentColumn}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onNodePress && onNodePress({ ...parentNode, children: childBranches }, 'parent')}
                  style={[styles.nodeBox, styles.parentBox, { maxWidth: nodeBoxMaxWidth }]}
                >
                  <Text
                    style={[styles.nodeLabel, styles.parentLabelText, isMobile && styles.mobileText]}
                    numberOfLines={3}
                  >
                    {parentLabel}
                  </Text>
                </TouchableOpacity>

                <View style={styles.parentStemRow}>
                  <View style={[styles.horizLine, { width: isMobile ? 14 : 22 }]} />
                </View>
              </View>

              {/* Right Area: Vertical trunk + Child branches + Grandchildren + Dashed divider lines */}
              <View style={styles.childrenStackColumn}>
                {childBranches.map((child, childIdx) => {
                  const isFirst = childIdx === 0;
                  const isLast = childIdx === childBranches.length - 1;
                  const childLabel =
                    child.label || String(child.id ?? `Child Label ${childIdx + 1}`);
                  const hasGrandChildren = Array.isArray(child.children) && child.children.length > 0;

                  return (
                    <View key={String(child.id ?? childIdx)} style={styles.childRowWrapper}>
                      {/* Main Branch Row (Child + optional Grandchildren) */}
                      <View style={styles.childBranchRow}>
                        {/* Vertical Spine Segment + Horizontal Tick to Child */}
                        <View
                          style={[
                            styles.spineCell,
                            { width: branchConnectorWidth },
                          ]}
                        >
                          {/* Upper vertical line */}
                          {!isFirst && <View style={styles.spineTopHalf} />}
                          {/* Lower vertical line */}
                          {!isLast && <View style={styles.spineBottomHalf} />}
                          {/* Horizontal tick into Child */}
                          <View
                            style={[
                              styles.spineTick,
                              { width: Math.max(8, branchConnectorWidth - 4) },
                            ]}
                          />
                        </View>

                        {/* Child Node */}
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => onNodePress && onNodePress(child, 'child')}
                          style={[
                            styles.nodeBox,
                            styles.childBox,
                            { maxWidth: nodeBoxMaxWidth },
                          ]}
                        >
                          <Text
                            style={[styles.nodeLabel, isMobile && styles.mobileText]}
                            numberOfLines={3}
                          >
                            {childLabel}
                          </Text>
                        </TouchableOpacity>

                        {/* Arrow from Child to Grandchildren Bracket */}
                        {hasGrandChildren && (
                          <View style={styles.arrowConnector}>
                            <View style={[styles.horizLine, { width: isMobile ? 12 : 18 }]} />
                            <Text style={styles.arrowHead}>▶</Text>
                          </View>
                        )}

                        {/* Grandchildren Column */}
                        {hasGrandChildren && (
                          <View style={styles.grandChildrenColumn}>
                            {child.children.map((grandChild, gcIdx) => {
                              const gcIsFirst = gcIdx === 0;
                              const gcIsLast = gcIdx === child.children.length - 1;
                              const gcLabel =
                                grandChild.label ||
                                String(grandChild.id ?? `Child Label`);

                              return (
                                <View
                                  key={String(grandChild.id ?? gcIdx)}
                                  style={styles.grandChildRow}
                                >
                                  {/* Bracket Line + Arrow into Grandchild */}
                                  <View
                                    style={[
                                      styles.grandBracketCell,
                                      { width: grandConnectorWidth + 14 },
                                    ]}
                                  >
                                    {!gcIsFirst && <View style={styles.grandSpineTop} />}
                                    {!gcIsLast && <View style={styles.grandSpineBottom} />}
                                    <View
                                      style={[
                                        styles.grandHorizBranch,
                                        { width: grandConnectorWidth },
                                      ]}
                                    />
                                    <Text style={styles.arrowHead}>▶</Text>
                                  </View>

                                  {/* Grandchild Node */}
                                  <TouchableOpacity
                                    activeOpacity={0.75}
                                    onPress={() =>
                                      onNodePress && onNodePress(grandChild, 'grandchild')
                                    }
                                    style={[
                                      styles.nodeBox,
                                      styles.grandChildBox,
                                      { maxWidth: nodeBoxMaxWidth },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.nodeLabel,
                                        isMobile && styles.mobileText,
                                      ]}
                                      numberOfLines={3}
                                    >
                                      {gcLabel}
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                              );
                            })}
                          </View>
                        )}
                      </View>

                      {/* Dashed Separator Line & Caption ("line - <child label>") */}
                      <View style={styles.dashedRowSection}>
                        <View style={styles.dashedLine} />
                        <Text
                          style={[
                            styles.dashedCaption,
                            isMobile && styles.mobileCaptionText,
                          ]}
                          numberOfLines={1}
                        >
                          line - {childLabel}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    maxWidth: '100%',
    backgroundColor: '#FFFFFF',
    overflow: 'scroll',
  },
topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  topIconButton: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topIconText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 16,
  },
  topSubtitleCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  modalSubtitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  horizontalScrollView: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  verticalScrollView: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  horizontalScrollContent: {
    flexGrow: 1,
    minWidth: '100%',
    minHeight: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  verticalScrollContent: {
    flexGrow: 1,
    minWidth: '100%',
    minHeight: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 12,
  },
  treeCanvas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    alignSelf: 'center',
  },
  parentColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: 2,
  },
  parentStemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  horizLine: {
    height: 1.5,
    backgroundColor: '#111827',
  },
  childrenStackColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  childRowWrapper: {
    width: '100%',
  },
  childBranchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  spineCell: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    position: 'relative',
    minHeight: 54,
  },
  spineTopHalf: {
    position: 'absolute',
    top: 0,
    bottom: '50%',
    left: 0,
    width: 1.5,
    backgroundColor: '#111827',
  },
  spineBottomHalf: {
    position: 'absolute',
    top: '50%',
    bottom: 0,
    left: 0,
    width: 1.5,
    backgroundColor: '#111827',
  },
  spineTick: {
    height: 1.5,
    backgroundColor: '#111827',
    marginLeft: 0,
  },
  nodeBox: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  parentBox: {
    borderColor: '#94A3B8',
    backgroundColor: '#F8FAFC',
  },
  childBox: {
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  grandChildBox: {
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  nodeLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 18,
  },
  parentLabelText: {
    fontWeight: '700',
  },
  mobileText: {
    fontSize: 11,
    lineHeight: 15,
  },
  arrowConnector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
  },
  arrowHead: {
    fontSize: 10,
    color: '#111827',
    marginLeft: 1,
  },
  grandChildrenColumn: {
    justifyContent: 'center',
    marginLeft: 2,
  },
  grandChildRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
  },
  grandBracketCell: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    minHeight: 34,
  },
  grandSpineTop: {
    position: 'absolute',
    top: 0,
    bottom: '50%',
    left: 0,
    width: 1.5,
    backgroundColor: '#111827',
  },
  grandSpineBottom: {
    position: 'absolute',
    top: '50%',
    bottom: 0,
    left: 0,
    width: 1.5,
    backgroundColor: '#111827',
  },
  grandHorizBranch: {
    height: 1.5,
    backgroundColor: '#111827',
  },
  dashedRowSection: {
    width: '100%',
    marginTop: 4,
    marginBottom: 4,
    justifyContent: 'center',
  },
  dashedLine: {
    width: '100%',
    height: 1,
    borderStyle: 'dashed',
    borderTopWidth: 1.2,
    borderColor: '#334155',
  },
  dashedCaption: {
    alignSelf: 'flex-end',
    fontSize: 12,
    color: '#111827',
    marginTop: 2,
    paddingRight: 4,
  },
  mobileCaptionText: {
    fontSize: 10,
  },
  stateBox: {
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateText: {
    marginTop: 8,
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
  },
});

export default TreePanel;