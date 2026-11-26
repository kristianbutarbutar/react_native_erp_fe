import React, { useState, useEffect, createElement } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { getObjectRecords } from './../apiService';
import {saveControl} from './ts/ChecklistPanel';

interface ChecklistPanelProps {
  fromobjectid: string;
  sessionid: string;
  toobjectid: string;
}

const COMPACT_PADDING = '2px';
const COMPACT_MARGIN = '2px';

const SaveIcon = ({ color = '#FFFFFF', size = 14 }: { color?: string; size?: number }) =>
  createElement('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }, 
    createElement('path', { d: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z' }),
    createElement('polyline', { points: '17 21 17 13 7 13 7 21' }),
    createElement('polyline', { points: '7 3 7 8 15 8' })
  );

const tableStyles = `
  .checklist-matrix-container {
    width: 100%;
    height: 100%;
    overflow: auto;
    background-color: #ffffff;
    box-sizing: border-box;
    margin: ${COMPACT_MARGIN};
    padding: ${COMPACT_PADDING};
  }
  .checklist-matrix-container table {
    width: max-content;
    min-width: 100%;
    border-collapse: collapse;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 11px;
    color: #334155;
  }
  .checklist-matrix-container th {
    background-color: #F8FAFC;
    color: #475569;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 11px;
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
  .checklist-matrix-container td {
    padding: ${COMPACT_PADDING};
    margin: ${COMPACT_MARGIN};
    border-bottom: 1px solid #F1F5F9;
    border-right: 1px solid #F1F5F9;
    vertical-align: middle;
    white-space: nowrap;
  }
  .checklist-matrix-container tr:nth-child(even) {
    background-color: #FAFAFA;
  }
  .checklist-matrix-container tr:hover td {
    background-color: #EEF2FF;
  }
`;

export const ChecklistPanel: React.FC<ChecklistPanelProps> = ({
  fromobjectid,
  sessionid,
  toobjectid,
}) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  // Default is maximized dimension on initial load
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const [rowItems, setRowItems] = useState<any[]>([]);
  const [columnHeaders, setColumnHeaders] = useState<any[]>([]);
  const [checkedState, setCheckedState] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const [rsp1, rsp2]: [any, any] = await Promise.all([
          getObjectRecords({
            objectid: fromobjectid,
            whereClause: [],
            filterColumns: [],
            sessionid: sessionid || '',
          }),
          getObjectRecords({
            objectid: toobjectid,
            whereClause: [],
            filterColumns: [],
            sessionid: sessionid || '',
          }),
        ]);

        const extractedRows = Array.isArray(rsp1?.data) ? rsp1.data : [];
        const rawColumns = Array.isArray(rsp2?.columns?.columns) ? rsp2.columns.columns : [];
        
        // Filter out columns where visible !== 'YES'
        const extractedColumns = rawColumns.filter((col: any) => col.visible === 'YES');

        setRowItems(extractedRows);
        setColumnHeaders(extractedColumns);
      } catch (err: any) {
        console.error('Error loading checklist matrix:', err);
        setError(err?.message || 'Failed to load checklist records.');
      } finally {
        setLoading(false);
      }
    };

    if (fromobjectid && toobjectid) {
      fetchData();
    }
  }, [fromobjectid, toobjectid, sessionid]);

  const handleCheckboxChange = (rowId: string, colKey: string) => {
    const key = `${rowId}_${colKey}`;
    setCheckedState((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Handler for saving matrix attributes into the requested JSON envelope format
  const handleSave = async () => {
    try {
      setLoading(true);

      // Loop through records of Object ID Menu (rowItems)
      for (const row of rowItems) {
        const rowId = row.id || row.recordid;

        // Map every visible column to its respective column name and checked value ("1" or "0")
        const columnsPayload = columnHeaders.map((col) => {
          const colName = col.col_name || col.key || col.name;
          const matrixKey = `${rowId}_${colName}`;
          const isChecked = !!checkedState[matrixKey];

          return {
            col_name: colName,
            value: isChecked ? "1" : "0",
          };
        });

        // Construct the exact requested record payload structure
        const recordPayload = {
          objectid: toobjectid,
          columns: columnsPayload,
          sessionid: sessionid || '',
          recordid: rowId,
        };
        
        saveControl(recordPayload );
        // TODO: Dispatch recordPayload to backend persistence service for `toobjectid`
      }

      alert('Checklist matrix records successfully serialized and saved!');
      
    } catch (err: any) {
      console.error('Error saving checklist matrix:', err);
      setError(err?.message || 'Failed to save checklist matrix.');
    } finally {
      setLoading(false);
    }
  };

  const renderTableHtml = () => {
    if (rowItems.length === 0 || columnHeaders.length === 0) {
      return `<div style="padding: 20px; text-align: center; color: #94A3B8;">No records found for checklist matrix.</div>`;
    }

    let html = `<table><thead><tr><th>Object Id Menu</th>`;
    columnHeaders.forEach((col, idx) => {
      const colLabel = col.label || col.name || `Col ${idx + 1}`;
      html += `<th>${colLabel}</th>`;
    });
    html += `</tr></thead><tbody>`;

    rowItems.forEach((row, rIdx) => {
      const rowId = row.id || row.recordid || rIdx;
      const rowLabel = row.label || row.name || `Item ${rIdx + 1}`;
      const rowDesc = row.description ? `<br/><span style="color: #64748B; font-size: 10px;">${row.description}</span>` : '';

      html += `<tr><td><strong>${rowLabel}</strong>${rowDesc}</td>`;

      columnHeaders.forEach((col, cIdx) => {
        const colName = col.col_name || col.key || col.name || cIdx;
        const isChecked = !!checkedState[`${rowId}_${colName}`];
        html += `<td style="text-align: center;"><input type="checkbox" data-row="${rowId}" data-col="${colName}" ${isChecked ? 'checked' : ''} style="margin: ${COMPACT_MARGIN}; padding: ${COMPACT_PADDING}; cursor: pointer;" /></td>`;
      });
      html += `</tr>`;
    });

    html += `</tbody></table>`;
    return html;
  };

  const handleTableClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target && target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
      const rowId = target.getAttribute('data-row');
      const colName = target.getAttribute('data-col');
      if (rowId && colName) {
        handleCheckboxChange(rowId, colName);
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
            ? styles.containerMobile
            : isExpanded
            ? styles.containerFullscreen
            : styles.containerStandard,
        ]}
      >
        {/* ================= HEADER BOX ================= */}
        <View style={styles.headerBox}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setIsExpanded(!isExpanded)}
            accessibilityLabel={isExpanded ? 'Restore Panel' : 'Maximize Panel'}
          >
            <Text style={styles.iconText}>{isExpanded ? '🗗' : '⤢'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checklist Management Panel</Text>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => console.log('Panel Closed')}
            accessibilityLabel="Close Panel"
          >
            <Text style={styles.iconText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* ================= ACTION BOX ================= */}
        <View style={styles.actionBox}>
          <Text style={styles.actionBoxText}>
            Source: {fromobjectid} | Target: {toobjectid}
          </Text>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <SaveIcon color="#FFFFFF" size={14} />
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* ================= CONTENT BOX ================= */}
        <View style={styles.contentBox}>
          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="small" color="#2563EB" />
              <Text style={styles.loadingText}>Loading matrix records...</Text>
            </View>
          ) : error ? (
            <View style={styles.centerContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            createElement('div', {
              className: 'checklist-matrix-container',
              onClick: handleTableClick,
              dangerouslySetInnerHTML: { __html: renderTableHtml() },
            })
          )}
        </View>

        {/* ================= FOOTER BOX ================= */}
        <View style={styles.footerBox}>
          <Text style={styles.footerText}>Secure Checklist Integration • v1.0</Text>
        </View>
      </View>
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
  containerMobile: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
  headerBox: {
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  iconText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
  },
  actionBox: {
    height: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
  },
  actionBoxText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  contentBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 0,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },
  errorText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '500',
    textAlign: 'center',
  },
  footerBox: {
    height: 36,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  footerText: {
    fontSize: 10,
    color: '#94A3B8',
  },
});

export default ChecklistPanel;