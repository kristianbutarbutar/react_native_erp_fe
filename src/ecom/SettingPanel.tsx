import React, { useState, useEffect, createElement } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  useWindowDimensions,
  SafeAreaView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { getObjectRecords } from './../apiService';
import { tableRecords } from './../panel/ts/ObjectRecords';
import LoginPanel from './../customer/LoginPanel';

const PAGE_SIZE = 10;
const COMPACT_FONT_SIZE = '11px';
const COMPACT_PADDING = '2px';
const COMPACT_MARGIN = '2px';

interface SettingPanelProps {
  objectid: string;
  sessionid: string;
  recordid: string;
  traceClose: (close: string) => void;
}

const ArrowLeftIcon = ({ color = '#000000', size = 14 }: { color?: string; size?: number }) =>
  createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    createElement('polygon', { points: '19 20 5 12 19 4 19 20' })
  );

const ArrowRightIcon = ({ color = '#000000', size = 14 }: { color?: string; size?: number }) =>
  createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    createElement('polygon', { points: '5 4 19 12 5 20 5 4' })
  );

const tableStyles = `
  .setting-panel-table-container {
    width: 100%;
    max-width: 100%;
    height: 100%;
    max-height: 100%;
    overflow-x: auto;
    overflow-y: auto;
    background-color: #ffffff;
    box-sizing: border-box;
    display: block;
    cursor: default;
    margin: ${COMPACT_MARGIN};
    padding: ${COMPACT_PADDING};
  }

  .setting-panel-table-container::-webkit-scrollbar {
    width: 4px;
    height: 4px;
  }
  .setting-panel-table-container::-webkit-scrollbar-track {
    background: #F1F5F9;
  }
  .setting-panel-table-container::-webkit-scrollbar-thumb {
    background: #CBD5E1;
    border-radius: 2px;
  }
  .setting-panel-table-container::-webkit-scrollbar-thumb:hover {
    background: #94A3B8;
  }

  .setting-panel-table-container table {
    width: max-content;
    min-width: 100%;
    border-collapse: collapse;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: ${COMPACT_FONT_SIZE};
    color: #334155;
    margin: ${COMPACT_MARGIN};
  }

  .setting-panel-table-container th {
    background-color: #F8FAFC;
    color: #475569;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-size: ${COMPACT_FONT_SIZE};
    text-align: left;
    padding: ${COMPACT_PADDING};
    margin: ${COMPACT_MARGIN};
    border-bottom: 1.5px solid #E2E8F0;
    border-right: 1px solid #F1F5F9;
    white-space: nowrap;
    position: sticky;
    top: 0;
    z-index: 10;
  }

  .setting-panel-table-container td {
    padding: ${COMPACT_PADDING};
    margin: ${COMPACT_MARGIN};
    border-bottom: 1px solid #F1F5F9;
    border-right: 1px solid #F1F5F9;
    vertical-align: middle;
    white-space: nowrap;
    cursor: pointer;
  }

  .setting-panel-table-container tr:nth-child(even) {
    background-color: #FAFAFA;
  }

  .setting-panel-table-container tr:hover td {
    background-color: #EEF2FF;
    color: #312E81;
  }

  .setting-panel-table-container tr.selected-row td {
    background-color: #E0E7FF;
    color: #3730A3;
    font-weight: 600;
  }
`;

function sanitizeHtmlTable(html: string): string {
  if (!html || typeof html !== 'string') return '';

  return html.replace(/(<td\b[^>]*>)([\s\S]*?)(<\/td>)/gi, (match, openTag, cellContent, closeTag) => {
    if (cellContent.includes('<input') || cellContent.includes('<select')) {
      return match;
    }

    const trimmed = cellContent.trim();
    if (trimmed.startsWith('[')) {
      const bracketMatch = trimmed.match(/^\[(.*?)\]\s*(.*)$/);
      if (bracketMatch) {
        const textOnly = bracketMatch[2] && bracketMatch[2].trim().length > 0 ? bracketMatch[2].trim() : bracketMatch[1];
        return `${openTag}${textOnly}${closeTag}`;
      }
    }

    return match;
  });
}

export const SettingPanel: React.FC<SettingPanelProps> = ({
  objectid,
  sessionid,
  recordid,
  traceClose,
}) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const [currentSessionId, setCurrentSessionId] = useState<string>(sessionid || '');
  const [showLoginModal, setShowLoginModal] = useState<boolean>(!sessionid || sessionid.trim() === '');

  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Hierarchical State
  const [l1Items, setL1Items] = useState<any[]>([]);
  const [activeL1Item, setActiveL1Item] = useState<any | null>(null);

  const [l2Tabs, setL2Tabs] = useState<any[]>([]);
  const [activeL2Tab, setActiveL2Tab] = useState<any | null>(null);

  // Table & Pagination State
  const [currentFormId, setCurrentFormId] = useState<string>(objectid);
  const [pageParentId, setPageParentId] = useState<string>('');
  const [rowStart, setRowStart] = useState<number>(1);
  const [rowEnd, setRowEnd] = useState<number>(PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [htmlTable, setHtmlTable] = useState<string>('');
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [tableLoading, setTableLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleClose = () => {
    traceClose(`Panel closed for record: ${recordid} in session: ${currentSessionId}`);
  };

  const extractArrayData = (response: any): any[] => {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    if (Array.isArray(response.data)) return response.data;
    if (Array.isArray(response.result)) return response.result;
    if (Array.isArray(response.rows)) return response.rows;
    return [];
  };

  const fetchL1Menu = async () => {
    setLoading(true);
    setError('');
    try {
      const __rep1: any = await getObjectRecords({
        objectid: objectid,
        whereClause: [{ col_name: 'pid', value: recordid }],
        filterColumns: [], sessionid: sessionid
      });

      const records1 = extractArrayData(__rep1);
      setL1Items(records1);

      if (records1.length > 0) {
        handleSelectL1(records1[0]);
      }
    } catch (err: any) {
      console.error('Error fetching L1 menu records:', err);
      setError(err?.message || 'Failed to load L1 menu items.');
    } finally {
      setLoading(false);
    }
  };

  // On load session check and conditional data fetch
  useEffect(() => {
    const trimmedSession = (currentSessionId || '').trim();

    console.log("trimmedSession > ", trimmedSession);

    if (!trimmedSession) {
      setShowLoginModal(true);
    } else {
      setShowLoginModal(false);
      if (objectid && recordid) {
        fetchL1Menu();
      }
    }
  }, [currentSessionId, objectid, recordid]);

  const handleLoginSuccess = (userData: any) => {
    const newSession = userData?.id || userData?.username || 'active-session';
    setCurrentSessionId(newSession);
    setShowLoginModal(false);
  };

  const handleSelectL1 = async (recordItem: any) => {
    setActiveL1Item(recordItem);
    setL2Tabs([]);
    setActiveL2Tab(null);
    setHtmlTable('');
    setTotalRecords(0);

    const targetRecordId = recordItem.id || recordItem.recordid;
    if (!targetRecordId) return;

    setLoading(true);
    try {
      const __rep2: any = await getObjectRecords({
        objectid: objectid,
        whereClause: [{ col_name: 'pid', value: targetRecordId }],
        filterColumns: [],
      });

      const records2 = extractArrayData(__rep2);
      setL2Tabs(records2);

      if (records2.length > 0) {
        handleSelectL2(records2[0]);
      }
    } catch (err: any) {
      console.error('Error fetching L2 tab records:', err);
      setError(err?.message || 'Failed to load L2 tabs.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTableRecords = async (targetFormId: string, pidParam: string, start: number, end: number) => {
    if (!targetFormId || targetFormId.trim() === '') {
      setHtmlTable('');
      setTotalRecords(0);
      return;
    }
    setTableLoading(true);
    setError('');

    try {
      const whereClause = pidParam !== undefined && pidParam !== '' ? [{ col_name: 'pid', value: pidParam }] : [];
      const queryPayload = {
        tableName: targetFormId.trim(),
        whereClause: whereClause,
        row_start: start,
        row_end: end,
      };

      const response = await tableRecords(queryPayload);

      let rawResponse = response;
      if (typeof response === 'string') {
        try {
          rawResponse = JSON.parse(response);
        } catch (e) {
          // ignore parsing error
        }
      }

      const rawTableHtml =
        rawResponse?.htmlTable ||
        rawResponse?.data?.htmlTable ||
        (Array.isArray(rawResponse) && rawResponse[0]?.htmlTable) ||
        '';

      const total =
        rawResponse?.totalRecords ??
        rawResponse?.data?.totalRecords ??
        (Array.isArray(rawResponse) && rawResponse[0]?.totalRecords) ??
        0;

      setHtmlTable(sanitizeHtmlTable(rawTableHtml));
      setTotalRecords(Number(total) || 0);
      setRowStart(start);
      setRowEnd(end);
    } catch (err: any) {
      console.error('Error fetching table records:', err);
      setError(err?.message || 'Failed to fetch table records.');
      setHtmlTable('');
      setTotalRecords(0);
    } finally {
      setTableLoading(false);
    }
  };

  const handleSelectL2 = (tabRecord: any) => {
    setActiveL2Tab(tabRecord);
    const targetFormId = tabRecord.formid;
    const parentId = tabRecord.id || recordid;
    setCurrentFormId(targetFormId);
    setPageParentId(parentId);
    fetchTableRecords(targetFormId, parentId, 1, PAGE_SIZE);
  };

  const handleNavBackward = () => {
    if (rowStart <= 1 || tableLoading) return;
    const newStart = Math.max(1, rowStart - PAGE_SIZE);
    const newEnd = newStart + PAGE_SIZE - 1;
    fetchTableRecords(currentFormId, pageParentId, newStart, newEnd);
  };

  const handleNavForward = () => {
    if (tableLoading) return;
    if (totalRecords > 0 && rowEnd >= totalRecords) return;
    const newStart = rowStart + PAGE_SIZE;
    const newEnd = newStart + PAGE_SIZE - 1;
    fetchTableRecords(currentFormId, pageParentId, newStart, newEnd);
  };

  const isBackwardDisabled = rowStart <= 1 || tableLoading;
  const isForwardDisabled = tableLoading || (totalRecords > 0 && rowEnd >= totalRecords) || totalRecords === 0;
  const currentCountDisplay = totalRecords > 0 ? Math.min(rowEnd, totalRecords) : 0;

  const handleTableContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (!target || target.tagName === 'TH' || target.closest('th')) return;

    const row = target.closest('tr');
    if (row) {
      const radioButton = row.querySelector('input[type="radio"]') as HTMLInputElement | null;
      let radioVal = '';
      if (radioButton) {
        radioButton.checked = true;
        radioVal = radioButton.value || '';
      }
      const fallbackId = row.getAttribute('data-id') || row.cells[0]?.textContent?.trim() || '';
      const finalRecordId = radioVal || fallbackId;

      if (finalRecordId) {
        const container = e.currentTarget as HTMLElement;
        container.querySelectorAll('tr').forEach((r) => r.classList.remove('selected-row'));
        row.classList.add('selected-row');
        setSelectedRecordId(finalRecordId);
      }
    }
  };

  return (
    <View style={[styles.wrapper, (isExpanded || isMobile) && styles.wrapperExpanded]}>
      {createElement('style', null, tableStyles)}
      <View
        style={[
          styles.container,
          isMobile
            ? styles.containerMobileScreen
            : isExpanded
            ? styles.containerFullscreen
            : styles.containerStandard,
        ]}
      >
        {/* ================= HEADER BOX ================= */}
        <View style={styles.headerBox}>
          <View style={styles.headerLeftGroup}>
            {!isMobile && (
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => setIsExpanded(!isExpanded)}
                accessibilityLabel="Toggle Expand Panel"
              >
                <Text style={styles.iconText}>{isExpanded ? '🗗' : '⤢'}</Text>
              </TouchableOpacity>
            )}

            {isMobile && (
              <TouchableOpacity
                style={[styles.iconButton, { marginLeft: 0 }]}
                onPress={() => setMobileMenuOpen(true)}
                accessibilityLabel="Open Menu Drawer"
              >
                <Text style={styles.iconText}>☰</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Configuration Panel</Text>
            <Text style={styles.headerSubtitle}>
              Obj: {objectid || 'N/A'} | Rec: {recordid || 'N/A'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleClose}
            accessibilityLabel="Close Panel"
          >
            <Text style={styles.iconText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* ================= BODY AREA ================= */}
        <View style={styles.bodyArea}>
          {!isMobile && (
            <View style={styles.leftMenuBox}>
              <Text style={styles.sectionHeader}>NAVIGATION (L1)</Text>
              {loading && l1Items.length === 0 ? (
                <ActivityIndicator size="small" color="#2563EB" style={{ marginTop: 12 }} />
              ) : l1Items.length > 0 ? (
                <ScrollView showsVerticalScrollIndicator={false}>
                  {l1Items.map((item, idx) => {
                    const l1Label = item.label || item.name || `Menu ${idx + 1}`;
                    const isActive = activeL1Item?.id === item.id || activeL1Item?.recordid === item.recordid;
                    return (
                      <TouchableOpacity
                        key={item.id || item.recordid || idx}
                        style={[styles.menuItem, isActive && styles.menuItemActive]}
                        onPress={() => handleSelectL1(item)}
                      >
                        <Text style={[styles.menuItemText, isActive && styles.menuItemTextActive]}>
                          {l1Label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              ) : (
                <Text style={styles.emptyText}>No L1 records found.</Text>
              )}
            </View>
          )}

          <View style={styles.mainContentPane}>
            <View style={styles.tabBox}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {l2Tabs.map((tab, idx) => {
                  const l2Label = tab.label || tab.name || `Tab ${idx + 1}`;
                  const isActiveTab = activeL2Tab?.id === tab.id || activeL2Tab?.formid === tab.formid;
                  return (
                    <TouchableOpacity
                      key={tab.id || tab.formid || idx}
                      style={[styles.tabItem, isActiveTab && styles.tabItemActive]}
                      onPress={() => handleSelectL2(tab)}
                    >
                      <Text style={[styles.tabItemText, isActiveTab && styles.tabItemTextActive]}>
                        {l2Label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.paginationBar}>
              <Text style={styles.toolbarTitle}>Showing {currentFormId}</Text>
              <View style={styles.rightNavGroup}>
                <TouchableOpacity
                  style={[styles.navIconButton, isBackwardDisabled && styles.navIconButtonDisabled]}
                  onPress={handleNavBackward}
                  disabled={isBackwardDisabled}
                  accessibilityLabel="Previous 10 Records"
                >
                  <ArrowLeftIcon color={isBackwardDisabled ? '#94A3B8' : '#000000'} size={12} />
                </TouchableOpacity>

                <Text style={styles.navCounterText}>
                  {currentCountDisplay}/{totalRecords}
                </Text>

                <TouchableOpacity
                  style={[styles.navIconButton, isForwardDisabled && styles.navIconButtonDisabled]}
                  onPress={handleNavForward}
                  disabled={isForwardDisabled}
                  accessibilityLabel="Next 10 Records"
                >
                  <ArrowRightIcon color={isForwardDisabled ? '#94A3B8' : '#000000'} size={12} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.contentBox}>
              {tableLoading ? (
                <View style={styles.centerContainer}>
                  <ActivityIndicator size="small" color="#2563EB" />
                  <Text style={styles.loadingText}>Loading records...</Text>
                </View>
              ) : error ? (
                <View style={styles.centerContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : htmlTable ? (
                createElement('div', {
                  className: 'setting-panel-table-container',
                  onClick: handleTableContainerClick,
                  dangerouslySetInnerHTML: { __html: htmlTable },
                })
              ) : (
                <View style={styles.centerContainer}>
                  <Text style={styles.emptyText}>Select an L1 menu and L2 tab to load table records.</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* ================= FOOTER BOX ================= */}
        <View style={styles.footerBox}>
          <Text style={styles.footerText}>Secure Session Token Verified • v2.4.0</Text>
          <View style={styles.footerActionRow}>
            <TouchableOpacity style={styles.secondaryButton} onPress={handleClose}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryButton} onPress={() => traceClose('saved')}>
              <Text style={styles.primaryButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mobile Hamburger Menu Modal */}
        <Modal
          visible={mobileMenuOpen}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setMobileMenuOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <SafeAreaView style={styles.drawerContainer}>
              <View style={styles.drawerHeader}>
                <Text style={styles.drawerTitle}>Navigation Menu (L1)</Text>
                <TouchableOpacity onPress={() => setMobileMenuOpen(false)}>
                  <Text style={styles.iconText}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.drawerScroll}>
                {l1Items.map((item, idx) => (
                  <TouchableOpacity
                    key={item.id || idx}
                    style={[styles.menuItem, activeL1Item?.id === item.id && styles.menuItemActive]}
                    onPress={() => {
                      handleSelectL1(item);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Text style={[styles.menuItemText, activeL1Item?.id === item.id && styles.menuItemTextActive]}>
                      {item.label || item.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </SafeAreaView>
          </View>
        </Modal>
      </View>

      {/* ================= LOGIN PANEL OVERLAY MODAL ================= */}
      <Modal
        visible={showLoginModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => {}}
      >
        <View style={styles.loginModalOverlay}>
          <View style={[styles.loginModalContainer, isMobile && styles.loginModalMobileScreen]}>
            <LoginPanel
              sessionid={currentSessionId}
              onLoginSuccess={handleLoginSuccess}
              showLoginPanelOpen={(isOpen) => {
                if (!isOpen && !currentSessionId) {
                  // Keep modal visible if session is empty
                }
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 24 : 0,
  },
  wrapperExpanded: {
    padding: 0,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    display: 'flex',
    flexDirection: 'column',
  },
  containerStandard: {
    width: '100%',
    maxWidth: 1100,
    height: '85%',
    maxHeight: 750,
  },
  containerFullscreen: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
  containerMobileScreen: {
    width: '100%',
    height: '100%',
    maxWidth: '100%',
    maxHeight: '100%',
    borderRadius: 0,
  },
  headerBox: {
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  iconText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '600',
  },
  bodyArea: {
    flex: 1,
    flexDirection: 'row',
  },
  leftMenuBox: {
    width: 240,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  menuItemActive: {
    backgroundColor: '#f8f9fb',
  },
  menuItemText: {
    fontSize: 14,
    color: '#010202',
    fontWeight: '500',
  },
  menuItemTextActive: {
    color: '#090909',
    fontWeight: '600',
  },
  mainContentPane: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
  },
  tabBox: {
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  tabItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  tabItemActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  tabItemText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  tabItemTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  paginationBar: {
    height: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
  },
  toolbarTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  rightNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navIconButton: {
    width: 26,
    height: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconButtonDisabled: {
    backgroundColor: '#F1F5F9',
  },
  navCounterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
    minWidth: 40,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  contentBox: {
    flex: 1,
    padding: 0,
    backgroundColor: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '500',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },
  footerBox: {
    height: 60,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
  },
  footerText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  footerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
  primaryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#2563EB',
  },
  primaryButtonText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
  },
  drawerContainer: {
    width: '80%',
    maxWidth: 320,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? 24 : 0,
  },
  drawerHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  drawerScroll: {
    padding: 12,
  },
  loginModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
  },
  loginModalContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginModalMobileScreen: {
    width: '100%',
    height: '100%',
  },
});

export default SettingPanel;