import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  AlertTriangle, 
  Wrench, 
  Route, 
  Zap,
  Clock, 
  User, 
  MapPin,
  Phone,
  Camera,
  CheckCircle,
  XCircle,
  RefreshCw,
  Filter,
  Eye
} from 'lucide-react';

interface Issue {
  id: number;
  issue_type: string;
  severity: string;
  title: string;
  description: string;
  status: string;
  reported_by_name: string;
  vehicle_name?: string;
  registration_number?: string;
  latitude?: number;
  longitude?: number;
  photo_paths: string[];
  requires_immediate_response: boolean;
  affects_delivery: boolean;
  estimated_repair_time?: string;
  resolution?: string;
  resolved_by_name?: string;
  created_at: string;
  resolved_at?: string;
}

const IssueManagementDashboard: React.FC = () => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [resolution, setResolution] = useState('');
  const [estimatedCompletion, setEstimatedCompletion] = useState('');

  useEffect(() => {
    fetchIssues();
    
    // Set up real-time updates
    const interval = setInterval(fetchIssues, 30000);
    
    return () => clearInterval(interval);
  }, [statusFilter, severityFilter, typeFilter]);

  const fetchIssues = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (severityFilter) params.append('severity', severityFilter);
      if (typeFilter) params.append('issueType', typeFilter);

      const response = await fetch(`/api/issues?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setIssues(data.issues || []);
      }
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateIssueStatus = async (issueId: number, newStatus: string) => {
    try {
      const response = await fetch(`/api/issues/${issueId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus,
          resolution: resolution || undefined,
          estimatedCompletionTime: estimatedCompletion || undefined
        })
      });

      if (response.ok) {
        fetchIssues();
        setSelectedIssue(null);
        setResolution('');
        setEstimatedCompletion('');
      }
    } catch (error) {
      console.error('Error updating issue status:', error);
    }
  };

  const getIssueIcon = (type: string) => {
    switch (type) {
      case 'maintenance':
        return <Wrench className="w-4 h-4" />;
      case 'emergency':
        return <AlertTriangle className="w-4 h-4" />;
      case 'route_deviation':
        return <Route className="w-4 h-4" />;
      default:
        return <Zap className="w-4 h-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'high':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'in_progress':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'resolved':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'closed':
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const openLocation = (latitude: number, longitude: number) => {
    window.open(`https://www.google.com/maps?q=${latitude},${longitude}`, '_blank');
  };

  const criticalIssues = issues.filter(i => i.severity === 'critical' && i.status !== 'resolved' && i.status !== 'closed');
  const openIssues = issues.filter(i => i.status === 'open');
  const inProgressIssues = issues.filter(i => i.status === 'in_progress');

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Issue Management</h1>
          <p className="text-muted-foreground">
            Monitor and resolve fleet issues and emergencies
          </p>
        </div>
        <Button onClick={fetchIssues} disabled={loading} size="sm">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical Issues</p>
                <p className="text-2xl font-bold text-red-600">{criticalIssues.length}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Open Issues</p>
                <p className="text-2xl font-bold text-blue-600">{openIssues.length}</p>
              </div>
              <XCircle className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold text-yellow-600">{inProgressIssues.length}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Issues</p>
                <p className="text-2xl font-bold">{issues.length}</p>
              </div>
              <Filter className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Severity</Label>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All severities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All types</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="route_deviation">Route Issues</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Issues List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Issues ({issues.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 max-h-[600px] overflow-y-auto">
            {issues.map((issue) => (
              <Card 
                key={issue.id} 
                className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                  selectedIssue?.id === issue.id ? 'border-primary bg-primary/5' : ''
                } ${
                  issue.severity === 'critical' ? 'border-l-4 border-l-red-500' : ''
                }`}
                onClick={() => setSelectedIssue(issue)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getIssueIcon(issue.issue_type)}
                      <h4 className="font-medium">{issue.title}</h4>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="outline" className={getSeverityColor(issue.severity)}>
                        {issue.severity}
                      </Badge>
                      <Badge variant="outline" className={getStatusColor(issue.status)}>
                        {issue.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3" />
                      <span>{issue.reported_by_name}</span>
                      {issue.vehicle_name && (
                        <>
                          <span>•</span>
                          <span>{issue.vehicle_name} ({issue.registration_number})</span>
                        </>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Clock className="w-3 h-3" />
                      <span>{formatDate(issue.created_at)}</span>
                    </div>
                    
                    {issue.requires_immediate_response && (
                      <Badge variant="destructive" className="text-xs">
                        Immediate Response Required
                      </Badge>
                    )}
                    
                    {issue.affects_delivery && (
                      <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700">
                        Affects Delivery
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {issues.length === 0 && !loading && (
              <div className="text-center py-8 text-muted-foreground">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No issues found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Issue Details */}
        <Card>
          <CardHeader>
            <CardTitle>Issue Details</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedIssue ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{selectedIssue.title}</h3>
                  <div className="flex gap-2">
                    <Badge variant="outline" className={getSeverityColor(selectedIssue.severity)}>
                      {selectedIssue.severity}
                    </Badge>
                    <Badge variant="outline" className={getStatusColor(selectedIssue.status)}>
                      {selectedIssue.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div><strong>Type:</strong> {selectedIssue.issue_type.replace('_', ' ')}</div>
                  <div><strong>Reported by:</strong> {selectedIssue.reported_by_name}</div>
                  {selectedIssue.vehicle_name && (
                    <div><strong>Vehicle:</strong> {selectedIssue.vehicle_name} ({selectedIssue.registration_number})</div>
                  )}
                  <div><strong>Reported:</strong> {formatDate(selectedIssue.created_at)}</div>
                  {selectedIssue.resolved_at && (
                    <div><strong>Resolved:</strong> {formatDate(selectedIssue.resolved_at)}</div>
                  )}
                </div>

                <div>
                  <strong>Description:</strong>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedIssue.description}</p>
                </div>

                {selectedIssue.resolution && (
                  <div>
                    <strong>Resolution:</strong>
                    <p className="mt-1 text-sm text-muted-foreground">{selectedIssue.resolution}</p>
                  </div>
                )}

                {(selectedIssue.latitude && selectedIssue.longitude) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openLocation(selectedIssue.latitude!, selectedIssue.longitude!)}
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    View Location
                  </Button>
                )}

                {selectedIssue.photo_paths.length > 0 && (
                  <div>
                    <strong>Photos ({selectedIssue.photo_paths.length}):</strong>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {selectedIssue.photo_paths.map((photoPath, index) => (
                        <img
                          key={index}
                          src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${photoPath}`}
                          alt={`Issue photo ${index + 1}`}
                          className="w-full h-24 object-cover rounded border cursor-pointer"
                          onClick={() => window.open(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${photoPath}`)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Status Update Form */}
                {selectedIssue.status !== 'closed' && (
                  <div className="space-y-4 pt-4 border-t">
                    <h4 className="font-medium">Update Issue</h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="resolution">Resolution Notes</Label>
                      <Textarea
                        id="resolution"
                        value={resolution}
                        onChange={(e) => setResolution(e.target.value)}
                        placeholder="Describe the resolution or current progress..."
                        rows={3}
                      />
                    </div>

                    {selectedIssue.status === 'open' && (
                      <div className="space-y-2">
                        <Label htmlFor="estimatedCompletion">Estimated Completion Time</Label>
                        <Input
                          id="estimatedCompletion"
                          value={estimatedCompletion}
                          onChange={(e) => setEstimatedCompletion(e.target.value)}
                          placeholder="e.g., 2 hours, tomorrow morning"
                        />
                      </div>
                    )}

                    <div className="flex gap-2">
                      {selectedIssue.status === 'open' && (
                        <Button
                          size="sm"
                          onClick={() => updateIssueStatus(selectedIssue.id, 'in_progress')}
                        >
                          Start Working
                        </Button>
                      )}
                      
                      {selectedIssue.status === 'in_progress' && (
                        <Button
                          size="sm"
                          onClick={() => updateIssueStatus(selectedIssue.id, 'resolved')}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Mark Resolved
                        </Button>
                      )}
                      
                      {selectedIssue.status === 'resolved' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateIssueStatus(selectedIssue.id, 'closed')}
                        >
                          Close Issue
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Eye className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Select an issue to view details</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default IssueManagementDashboard;