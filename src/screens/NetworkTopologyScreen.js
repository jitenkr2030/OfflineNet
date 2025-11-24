import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  RefreshControl
} from 'react-native';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {
  selectAdvancedFeaturesStatus,
  selectActiveRoutes,
  selectNetworkMetrics
} from '../store/slices/voiceCallSlice';

import { colors } from '../constants/colors';

const { width, height } = Dimensions.get('window');

const NetworkTopologyScreen = () => {
  // Redux state
  const advancedFeaturesStatus = useSelector(selectAdvancedFeaturesStatus);
  const activeRoutes = useSelector(selectActiveRoutes);
  const networkMetrics = useSelector(selectNetworkMetrics);
  
  // Local state
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [viewMode, setViewMode] = useState('topology'); // 'topology', 'routes', 'metrics'
  
  // Mock network topology data
  const [networkTopology] = useState({
    nodes: [
      { id: 'user_1', x: 100, y: 100, type: 'current', label: 'You', connected: true },
      { id: 'user_2', x: 300, y: 80, type: 'peer', label: 'Alice', connected: true },
      { id: 'user_3', x: 200, y: 200, type: 'peer', label: 'Bob', connected: true },
      { id: 'user_4', x: 400, y: 150, type: 'peer', label: 'Charlie', connected: false },
      { id: 'user_5', x: 150, y: 300, type: 'peer', label: 'Diana', connected: true },
      { id: 'user_6', x: 350, y: 280, type: 'peer', label: 'Eve', connected: true },
    ],
    connections: [
      { from: 'user_1', to: 'user_2', quality: 'excellent', latency: 45 },
      { from: 'user_1', to: 'user_3', quality: 'good', latency: 78 },
      { from: 'user_2', to: 'user_3', quality: 'fair', latency: 120 },
      { from: 'user_2', to: 'user_4', quality: 'poor', latency: 250 },
      { from: 'user_3', to: 'user_5', quality: 'excellent', latency: 32 },
      { from: 'user_5', to: 'user_6', quality: 'good', latency: 65 },
      { from: 'user_4', to: 'user_6', quality: 'fair', latency: 145 },
    ]
  });

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const handleNodePress = (nodeId) => {
    setSelectedNode(selectedNode === nodeId ? null : nodeId);
  };

  const getConnectionColor = (quality) => {
    switch (quality) {
      case 'excellent': return colors.success;
      case 'good': return colors.primary;
      case 'fair': return colors.warning;
      case 'poor': return colors.error;
      default: return colors.textSecondary;
    }
  };

  const getNodeColor = (type, connected) => {
    if (!connected) return colors.disabled;
    switch (type) {
      case 'current': return colors.primary;
      case 'peer': return colors.success;
      default: return colors.textSecondary;
    }
  };

  const renderNode = (node) => {
    const isSelected = selectedNode === node.id;
    const isConnected = node.connected;
    
    return (
      <TouchableOpacity
        key={node.id}
        style={[
          styles.node,
          {
            left: node.x,
            top: node.y,
            backgroundColor: getNodeColor(node.type, isConnected),
            borderColor: isSelected ? colors.warning : 'transparent',
            borderWidth: isSelected ? 3 : 0,
          }
        ]}
        onPress={() => handleNodePress(node.id)}
        disabled={!isConnected}
      >
        <View style={styles.nodeIcon}>
          <Icon
            name={node.type === 'current' ? 'my-location' : 'person'}
            size={20}
            color={colors.white}
          />
        </View>
        <Text style={styles.nodeLabel} numberOfLines={1}>
          {node.label}
        </Text>
        {isSelected && (
          <View style={styles.nodeDetails}>
            <Text style={styles.nodeDetailText}>
              ID: {node.id.slice(-6)}
            </Text>
            <Text style={styles.nodeDetailText}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderConnection = (connection, index) => {
    const fromNode = networkTopology.nodes.find(n => n.id === connection.from);
    const toNode = networkTopology.nodes.find(n => n.id === connection.to);
    
    if (!fromNode || !toNode) return null;
    
    const midX = (fromNode.x + toNode.x) / 2;
    const midY = (fromNode.y + toNode.y) / 2;
    
    return (
      <React.Fragment key={`${connection.from}-${connection.to}`}>
        <View
          style={[
            styles.connection,
            {
              left: Math.min(fromNode.x, toNode.x),
              top: Math.min(fromNode.y, toNode.y),
              width: Math.abs(toNode.x - fromNode.x),
              height: Math.abs(toNode.y - fromNode.y),
              borderColor: getConnectionColor(connection.quality),
            }
          ]}
        />
        <View
          style={[
            styles.connectionLabel,
            {
              left: midX - 20,
              top: midY - 10,
            }
          ]}
        >
          <Text style={styles.connectionLabelText}>
            {connection.latency}ms
          </Text>
        </View>
      </React.Fragment>
    );
  };

  const renderTopologyView = () => (
    <View style={styles.topologyContainer}>
      <View style={styles.networkCanvas}>
        {/* Render connections first (behind nodes) */}
        {networkTopology.connections.map((connection, index) => 
          renderConnection(connection, index)
        )}
        
        {/* Render nodes */}
        {networkTopology.nodes.map(node => renderNode(node))}
      </View>
      
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Connection Quality</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Excellent</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: colors.primary }]} />
            <Text style={styles.legendText}>Good</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: colors.warning }]} />
            <Text style={styles.legendText}>Fair</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: colors.error }]} />
            <Text style={styles.legendText}>Poor</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderRoutesView = () => (
    <View style={styles.routesContainer}>
      <Text style={styles.sectionTitle}>Active Multi-Hop Routes</Text>
      
      {activeRoutes.length > 0 ? (
        activeRoutes.map((route, index) => (
          <View key={index} style={styles.routeCard}>
            <View style={styles.routeHeader}>
              <Icon name="route" size={24} color={colors.primary} />
              <Text style={styles.routeTitle}>Route {index + 1}</Text>
            </View>
            <Text style={styles.routePath}>
              Path: {route.path ? route.path.join(' → ') : 'Unknown'}
            </Text>
            <View style={styles.routeMetrics}>
              <Text style={styles.routeMetric}>
                Hops: {route.totalHops || 'N/A'}
              </Text>
              <Text style={styles.routeMetric}>
                Latency: {route.estimatedLatency || 'N/A'}ms
              </Text>
            </View>
          </View>
        ))
      ) : (
        <View style={styles.emptyState}>
          <Icon name="route" size={48} color={colors.textSecondary} />
          <Text style={styles.emptyStateText}>No active routes</Text>
          <Text style={styles.emptyStateSubtext}>
            Routes will appear when multi-hop calls are active
          </Text>
        </View>
      )}
    </View>
  );

  const renderMetricsView = () => (
    <View style={styles.metricsContainer}>
      <Text style={styles.sectionTitle}>Network Performance Metrics</Text>
      
      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Icon name="speed" size={24} color={colors.primary} />
          <Text style={styles.metricTitle}>Bandwidth</Text>
          <Text style={styles.metricValue}>{networkMetrics.bandwidth} kbps</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Icon name="schedule" size={24} color={colors.warning} />
          <Text style={styles.metricTitle}>Latency</Text>
          <Text style={styles.metricValue}>{networkMetrics.latency} ms</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Icon name="signal-cellular-alt" size={24} color={colors.success} />
          <Text style={styles.metricTitle}>Packet Loss</Text>
          <Text style={styles.metricValue}>{networkMetrics.packetLoss}%</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Icon name="network-check" size={24} color={colors.error} />
          <Text style={styles.metricTitle}>Jitter</Text>
          <Text style={styles.metricValue}>{networkMetrics.jitter} ms</Text>
        </View>
      </View>
      
      <View style={styles.qualityCard}>
        <Text style={styles.qualityTitle}>Overall Connection Quality</Text>
        <Text style={[
          styles.qualityValue,
          { color: getConnectionColor(networkMetrics.connectionQuality) }
        ]}>
          {networkMetrics.connectionQuality.toUpperCase()}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Network Topology</Text>
        <Text style={styles.subtitle}>
          Visualize your mesh network and connection routes
        </Text>
      </View>

      {/* View Mode Selector */}
      <View style={styles.viewModeSelector}>
        <TouchableOpacity
          style={[
            styles.viewModeButton,
            viewMode === 'topology' && styles.viewModeButtonActive
          ]}
          onPress={() => setViewMode('topology')}
        >
          <Text style={[
            styles.viewModeButtonText,
            viewMode === 'topology' && styles.viewModeButtonTextActive
          ]}>
            Topology
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.viewModeButton,
            viewMode === 'routes' && styles.viewModeButtonActive
          ]}
          onPress={() => setViewMode('routes')}
        >
          <Text style={[
            styles.viewModeButtonText,
            viewMode === 'routes' && styles.viewModeButtonTextActive
          ]}>
            Routes
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.viewModeButton,
            viewMode === 'metrics' && styles.viewModeButtonActive
          ]}
          onPress={() => setViewMode('metrics')}
        >
          <Text style={[
            styles.viewModeButtonText,
            viewMode === 'metrics' && styles.viewModeButtonTextActive
          ]}>
            Metrics
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content based on view mode */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {viewMode === 'topology' && renderTopologyView()}
        {viewMode === 'routes' && renderRoutesView()}
        {viewMode === 'metrics' && renderMetricsView()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 20,
    backgroundColor: colors.primary,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.white,
    opacity: 0.9,
  },
  viewModeSelector: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  viewModeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  viewModeButtonActive: {
    backgroundColor: colors.primary,
  },
  viewModeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  viewModeButtonTextActive: {
    color: colors.white,
  },
  content: {
    flex: 1,
  },
  topologyContainer: {
    padding: 16,
  },
  networkCanvas: {
    width: width - 32,
    height: 300,
    backgroundColor: colors.white,
    borderRadius: 12,
    position: 'relative',
    marginBottom: 16,
  },
  node: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  nodeIcon: {
    marginBottom: 2,
  },
  nodeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.white,
    textAlign: 'center',
  },
  nodeDetails: {
    position: 'absolute',
    top: 60,
    left: -50,
    width: 120,
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: 8,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    zIndex: 1000,
  },
  nodeDetailText: {
    fontSize: 10,
    color: colors.text,
    marginBottom: 2,
  },
  connection: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 1,
  },
  connectionLabel: {
    position: 'absolute',
    backgroundColor: colors.background,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  connectionLabelText: {
    fontSize: 8,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  legend: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 4,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  routesContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  routeCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  routeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 8,
  },
  routePath: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  routeMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  routeMetric: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  metricsContainer: {
    padding: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  metricTitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  qualityCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  qualityTitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  qualityValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});

export default NetworkTopologyScreen;