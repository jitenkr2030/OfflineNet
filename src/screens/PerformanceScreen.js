/**
 * Performance Optimization Screen - Phase 4
 * Enhanced user interface for performance monitoring and optimization
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Animated,
  Dimensions
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { colors } from '../constants/colors';
import {
  selectCurrentMetrics,
  selectPerformanceScore,
  selectCurrentIssues,
  selectPerformanceAlerts,
  selectOptimizationStrategies,
  selectActiveStrategies,
  selectOptimizerStatus,
  selectPerformanceThresholds,
  selectRecommendations,
  selectPerformanceStatistics,
  startPerformanceMonitoring,
  stopPerformanceMonitoring,
  optimizeMemoryUsage,
  optimizeNetworkPerformance,
  optimizeBatteryUsage,
  executeOptimizationStrategy,
  acknowledgeAlert,
  applyRecommendation
} from '../store/slices/performanceSlice';

const { width, height } = Dimensions.get('window');

const PerformanceScreen = () => {
  const dispatch = useDispatch();
  
  // Redux state
  const currentMetrics = useSelector(selectCurrentMetrics);
  const performanceScore = useSelector(selectPerformanceScore);
  const currentIssues = useSelector(selectCurrentIssues);
  const performanceAlerts = useSelector(selectPerformanceAlerts);
  const optimizationStrategies = useSelector(selectOptimizationStrategies);
  const activeStrategies = useSelector(selectActiveStrategies);
  const optimizerStatus = useSelector(selectOptimizerStatus);
  const thresholds = useSelector(selectPerformanceThresholds);
  const recommendations = useSelector(selectRecommendations);
  const statistics = useSelector(selectPerformanceStatistics);
  
  // Local state
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedSections, setExpandedSections] = useState(new Set());
  
  // Animation values
  const [scoreAnimation] = useState(new Animated.Value(0));
  const [metricAnimations] = useState({
    memory: new Animated.Value(0),
    network: new Animated.Value(0),
    battery: new Animated.Value(0),
    ui: new Animated.Value(0)
  });

  // Effects
  useEffect(() => {
    // Animate score changes
    Animated.timing(scoreAnimation, {
      toValue: performanceScore / 100,
      duration: 1000,
      useNativeDriver: false
    }).start();
    
    // Animate metric changes
    Object.keys(metricAnimations).forEach(key => {
      const value = getMetricValue(key) / 100;
      Animated.timing(metricAnimations[key], {
        toValue: value,
        duration: 800,
        useNativeDriver: false
      }).start();
    });
  }, [performanceScore, currentMetrics]);

  // Helper functions
  const getScoreColor = (score) => {
    if (score >= 90) return colors.success;
    if (score >= 70) return colors.warning;
    return colors.error;
  };

  const getMetricValue = (metric) => {
    switch (metric) {
      case 'memory': return currentMetrics.memory?.usage || 0;
      case 'network': return Math.min((currentMetrics.network?.latency || 0) / 10, 100);
      case 'battery': return currentMetrics.battery?.level || 100;
      case 'ui': return Math.min((currentMetrics.ui?.renderTime || 0) / 0.5, 100);
      default: return 0;
    }
  };

  const getMetricColor = (value, maxValue = 100) => {
    const percentage = (value / maxValue) * 100;
    if (percentage >= 90) return colors.success;
    if (percentage >= 70) return colors.warning;
    if (percentage >= 50) return colors.info;
    return colors.error;
  };

  const toggleSection = (section) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const handleOptimize = async (type) => {
    try {
      setRefreshing(true);
      
      switch (type) {
        case 'memory':
          await dispatch(optimizeMemoryUsage({ timestamp: new Date().toISOString() }));
          break;
        case 'network':
          await dispatch(optimizeNetworkPerformance({ timestamp: new Date().toISOString() }));
          break;
        case 'battery':
          await dispatch(optimizeBatteryUsage({ timestamp: new Date().toISOString() }));
          break;
      }
      
      Alert.alert('Optimization Complete', `${type.charAt(0).toUpperCase() + type.slice(1)} optimization completed successfully!`);
    } catch (error) {
      Alert.alert('Optimization Failed', `Failed to optimize ${type}: ${error.message}`);
    } finally {
      setRefreshing(false);
    }
  };

  const handleExecuteStrategy = async (strategyId) => {
    try {
      await dispatch(executeOptimizationStrategy({ strategyId, timestamp: new Date().toISOString() }));
      Alert.alert('Strategy Executed', 'Optimization strategy executed successfully!');
    } catch (error) {
      Alert.alert('Strategy Failed', `Failed to execute strategy: ${error.message}`);
    }
  };

  const handleAlertAcknowledgment = (alertId) => {
    dispatch(acknowledgeAlert({ alertId }));
  };

  const handleRecommendationApply = (recommendationId) => {
    dispatch(applyRecommendation({ recommendationId, appliedBy: 'user' }));
    Alert.alert('Recommendation Applied', 'Performance recommendation applied successfully!');
  };

  // Render functions
  const renderOverviewCard = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Icon name="dashboard" size={24} color={colors.primary} />
        <Text style={styles.cardTitle}>Performance Overview</Text>
      </View>
      
      {/* Performance Score */}
      <View style={styles.scoreContainer}>
        <Animated.View
          style={[
            styles.scoreCircle,
            {
              borderColor: getScoreColor(performanceScore),
              transform: [{
                scale: scoreAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1.2]
                })
              }]
            }
          ]}
        >
          <Text style={[styles.scoreText, { color: getScoreColor(performanceScore) }]}>
            {Math.round(performanceScore)}
          </Text>
          <Text style={styles.scoreLabel}>Score</Text>
        </Animated.View>
        
        <View style={styles.scoreDetails}>
          <View style={styles.scoreDetailItem}>
            <Text style={styles.scoreDetailLabel}>Memory</Text>
            <Text style={styles.scoreDetailValue}>
              {currentMetrics.memory?.usage || 0}%
            </Text>
          </View>
          <View style={styles.scoreDetailItem}>
            <Text style={styles.scoreDetailLabel}>Network</Text>
            <Text style={styles.scoreDetailValue}>
              {currentMetrics.network?.latency || 0}ms
            </Text>
          </View>
          <View style={styles.scoreDetailItem}>
            <Text style={styles.scoreDetailLabel}>Battery</Text>
            <Text style={styles.scoreDetailValue}>
              {currentMetrics.battery?.level || 0}%
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[
            styles.quickActionButton,
            { backgroundColor: getMetricColor(100 - (currentMetrics.memory?.usage || 0)) }
          ]}
          onPress={() => handleOptimize('memory')}
        >
          <Icon name="memory" size={20} color="#fff" />
          <Text style={styles.quickActionText}>Optimize Memory</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.quickActionButton,
            { backgroundColor: getMetricColor(100 - (currentMetrics.network?.latency || 0) / 5) }
          ]}
          onPress={() => handleOptimize('network')}
        >
          <Icon name="network-check" size={20} color="#fff" />
          <Text style={styles.quickActionText}>Optimize Network</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMetricsCard = () => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={() => toggleSection('metrics')}
      >
        <Icon name="analytics" size={24} color={colors.primary} />
        <Text style={styles.cardTitle}>Performance Metrics</Text>
        <Icon
          name={expandedSections.has('metrics') ? 'expand-less' : 'expand-more'}
          size={24}
          color={colors.primary}
        />
      </TouchableOpacity>
      
      {expandedSections.has('metrics') && (
        <View style={styles.cardContent}>
          {/* Memory Metrics */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Icon name="memory" size={20} color={colors.primary} />
              <Text style={styles.metricTitle}>Memory Usage</Text>
            </View>
            <View style={styles.metricProgress}>
              <Animated.View
                style={[
                  styles.metricProgressFill,
                  {
                    width: `${metricAnimations.memory.__getValue() * 100}%`,
                    backgroundColor: getMetricColor(currentMetrics.memory?.usage || 0, 100)
                  }
                ]}
              />
            </View>
            <Text style={styles.metricValue}>
              {currentMetrics.memory?.usage || 0}% / {Math.round((currentMetrics.memory?.total || 0) / (1024 * 1024 * 1024))}GB
            </Text>
          </View>

          {/* Network Metrics */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Icon name="network-wifi" size={20} color={colors.primary} />
              <Text style={styles.metricTitle}>Network Latency</Text>
            </View>
            <View style={styles.metricProgress}>
              <Animated.View
                style={[
                  styles.metricProgressFill,
                  {
                    width: `${metricAnimations.network.__getValue() * 100}%`,
                    backgroundColor: getMetricColor(currentMetrics.network?.latency || 0, 1000)
                  }
                ]}
              />
            </View>
            <Text style={styles.metricValue}>
              {currentMetrics.network?.latency || 0}ms
            </Text>
          </View>

          {/* Battery Metrics */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Icon name="battery-full" size={20} color={colors.primary} />
              <Text style={styles.metricTitle}>Battery Level</Text>
            </View>
            <View style={styles.metricProgress}>
              <Animated.View
                style={[
                  styles.metricProgressFill,
                  {
                    width: `${metricAnimations.battery.__getValue() * 100}%`,
                    backgroundColor: getMetricColor(currentMetrics.battery?.level || 100, 100)
                  }
                ]}
              />
            </View>
            <Text style={styles.metricValue}>
              {currentMetrics.battery?.level || 0}%
            </Text>
          </View>

          {/* UI Metrics */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Icon name="view-list" size={20} color={colors.primary} />
              <Text style={styles.metricTitle}>UI Performance</Text>
            </View>
            <View style={styles.metricProgress}>
              <Animated.View
                style={[
                  styles.metricProgressFill,
                  {
                    width: `${metricAnimations.ui.__getValue() * 100}%`,
                    backgroundColor: getMetricColor(currentMetrics.ui?.renderTime || 16.67, 50)
                  }
                ]}
              />
            </View>
            <Text style={styles.metricValue}>
              {currentMetrics.ui?.renderTime?.toFixed(2) || '0.00'}ms
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  const renderIssuesCard = () => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={() => toggleSection('issues')}
      >
        <Icon name="warning" size={24} color={colors.warning} />
        <Text style={styles.cardTitle}>Performance Issues</Text>
        {currentIssues.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{currentIssues.length}</Text>
          </View>
        )}
        <Icon
          name={expandedSections.has('issues') ? 'expand-less' : 'expand-more'}
          size={24}
          color={colors.primary}
        />
      </TouchableOpacity>
      
      {expandedSections.has('issues') && (
        <View style={styles.cardContent}>
          {currentIssues.length === 0 ? (
            <Text style={styles.emptyText}>No performance issues detected</Text>
          ) : (
            currentIssues.map((issue, index) => (
              <View key={index} style={[styles.issueItem, { borderLeftColor: getIssueColor(issue.severity) }]}>
                <View style={styles.issueHeader}>
                  <Text style={styles.issueType}>{issue.type.replace('_', ' ')}</Text>
                  <View style={[styles.severityBadge, { backgroundColor: getIssueColor(issue.severity) }]}>
                    <Text style={styles.severityText}>{issue.severity}</Text>
                  </View>
                </View>
                <Text style={styles.issueMessage}>{issue.message}</Text>
                <Text style={styles.issueMetric}>
                  Current: {issue.value} | Threshold: {issue.threshold}
                </Text>
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );

  const getIssueColor = (severity) => {
    switch (severity) {
      case 'CRITICAL': return colors.error;
      case 'WARNING': return colors.warning;
      default: return colors.info;
    }
  };

  const renderStrategiesCard = () => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={() => toggleSection('strategies')}
      >
        <Icon name="tune" size={24} color={colors.primary} />
        <Text style={styles.cardTitle}>Optimization Strategies</Text>
        <Icon
          name={expandedSections.has('strategies') ? 'expand-less' : 'expand-more'}
          size={24}
          color={colors.primary}
        />
      </TouchableOpacity>
      
      {expandedSections.has('strategies') && (
        <View style={styles.cardContent}>
          {Object.entries(optimizationStrategies).map(([id, strategy]) => (
            <View key={id} style={styles.strategyItem}>
              <View style={styles.strategyHeader}>
                <Text style={styles.strategyTitle}>{strategy.name}</Text>
                <View style={styles.strategyActions}>
                  <TouchableOpacity
                    style={styles.strategyButton}
                    onPress={() => handleExecuteStrategy(id)}
                  >
                    <Text style={styles.strategyButtonText}>Execute</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.strategyDescription}>{strategy.description}</Text>
              <View style={styles.strategyActions}>
                {strategy.actions.map((action, index) => (
                  <Text key={index} style={styles.strategyAction}>
                    • {action}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderRecommendationsCard = () => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={() => toggleSection('recommendations')}
      >
        <Icon name="lightbulb" size={24} color={colors.info} />
        <Text style={styles.cardTitle}>Recommendations</Text>
        <Icon
          name={expandedSections.has('recommendations') ? 'expand-less' : 'expand-more'}
          size={24}
          color={colors.primary}
        />
      </TouchableOpacity>
      
      {expandedSections.has('recommendations') && (
        <View style={styles.cardContent}>
          {recommendations.length === 0 ? (
            <Text style={styles.emptyText}>No recommendations at this time</Text>
          ) : (
            recommendations.map((rec, index) => (
              <View key={index} style={styles.recommendationItem}>
                <View style={styles.recommendationHeader}>
                  <Text style={styles.recommendationTitle}>{rec.title}</Text>
                  <TouchableOpacity
                    style={styles.recommendationButton}
                    onPress={() => handleRecommendationApply(rec.id)}
                  >
                    <Text style={styles.recommendationButtonText}>Apply</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.recommendationDescription}>{rec.description}</Text>
                <Text style={styles.recommendationCategory}>{rec.category}</Text>
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );

  return (
    <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Performance Optimization</Text>
        <Text style={styles.headerSubtitle}>
          Monitor and optimize your app's performance
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 1000);
            }}
          />
        }
      >
        {renderOverviewCard()}
        {renderMetricsCard()}
        {renderIssuesCard()}
        {renderStrategiesCard()}
        {renderRecommendationsCard()}

        {/* Statistics Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="bar-chart" size={24} color={colors.primary} />
            <Text style={styles.cardTitle}>Statistics</Text>
          </View>
          <View style={styles.cardContent}>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{statistics.totalOptimizationCycles}</Text>
                <Text style={styles.statLabel}>Optimization Cycles</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{statistics.successfulOptimizations}</Text>
                <Text style={styles.statLabel}>Successful</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{statistics.criticalAlerts}</Text>
                <Text style={styles.statLabel}>Critical Alerts</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{Math.round(statistics.averageScore)}</Text>
                <Text style={styles.statLabel}>Avg Score</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 12,
    flex: 1,
  },
  cardContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 12,
    color: '#666',
  },
  scoreDetails: {
    flex: 1,
  },
  scoreDetailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scoreDetailLabel: {
    fontSize: 14,
    color: '#666',
  },
  scoreDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  quickActionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  metricRow: {
    marginBottom: 20,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 8,
  },
  metricProgress: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  metricProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  metricValue: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  issueItem: {
    borderLeftWidth: 4,
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 4,
    marginBottom: 12,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  issueType: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  severityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  issueMessage: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 4,
  },
  issueMetric: {
    fontSize: 12,
    color: '#666',
  },
  strategyItem: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  strategyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  strategyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  strategyActions: {
    flexDirection: 'column',
  },
  strategyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  strategyButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  strategyDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  strategyAction: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  recommendationItem: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  recommendationButton: {
    backgroundColor: colors.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  recommendationButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  recommendationDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  recommendationCategory: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  badge: {
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: 8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
});

export default PerformanceScreen;