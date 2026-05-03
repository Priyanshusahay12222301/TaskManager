import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';
import { AlertCircle, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from './ui/button';
import { fetchDashboard } from '../api/dashboard';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
  });

  if (isLoading) {
    return <div className="text-slate-600">Loading dashboard...</div>;
  }

  if (error || !data) {
    return <div className="text-red-600">Failed to load dashboard.</div>;
  }

  const { tasks, projects, activityLogs, users } = data;

  const myTasks = tasks.filter(task => task.assigneeId === user?.id);
  const overdueTasks = tasks.filter(task => {
    if (!task.dueDate) return false;
    return new Date(task.dueDate) < new Date() && task.status !== 'DONE';
  });

  const tasksByStatus = [
    { name: 'To Do', value: tasks.filter(t => t.status === 'TODO').length, color: '#94a3b8' },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'IN_PROGRESS').length, color: '#3b82f6' },
    { name: 'In Review', value: tasks.filter(t => t.status === 'IN_REVIEW').length, color: '#f59e0b' },
    { name: 'Done', value: tasks.filter(t => t.status === 'DONE').length, color: '#10b981' },
  ];

  const tasksByPriority = [
    { name: 'Critical', count: tasks.filter(t => t.priority === 'CRITICAL').length },
    { name: 'High', count: tasks.filter(t => t.priority === 'HIGH').length },
    { name: 'Medium', count: tasks.filter(t => t.priority === 'MEDIUM').length },
    { name: 'Low', count: tasks.filter(t => t.priority === 'LOW').length },
  ];

  const getProjectProgress = (projectId: string) => {
    const projectTasks = tasks.filter(t => t.projectId === projectId);
    if (projectTasks.length === 0) return 0;
    const doneTasks = projectTasks.filter(t => t.status === 'DONE').length;
    return Math.round((doneTasks / projectTasks.length) * 100);
  };

  const activeProjects = projects.filter(p => p.status === 'ACTIVE');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">Dashboard</h1>
        <p className="text-slate-600">Welcome back, {user?.name}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Tasks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{tasks.length}</div>
            <p className="text-xs text-slate-600 mt-1">
              {tasks.filter(t => t.status === 'DONE').length} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">My Tasks</CardTitle>
            <TrendingUp className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{myTasks.length}</div>
            <p className="text-xs text-slate-600 mt-1">
              {myTasks.filter(t => t.status !== 'DONE').length} in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Overdue Tasks</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-red-600">{overdueTasks.length}</div>
            <p className="text-xs text-slate-600 mt-1">Require attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Active Projects</CardTitle>
            <Clock className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{activeProjects.length}</div>
            <p className="text-xs text-slate-600 mt-1">In progress</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tasks by Status</CardTitle>
            <CardDescription>Distribution of all tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={tasksByStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {tasksByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tasks by Priority</CardTitle>
            <CardDescription>Priority distribution across projects</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={tasksByPriority}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Project Progress</CardTitle>
            <CardDescription>Completion status of active projects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeProjects.map(project => {
              const progress = getProjectProgress(project.id);
              return (
                <div key={project.id} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>{project.name}</span>
                    <span className="text-slate-600">{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
            <CardDescription>Tasks assigned to you</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {myTasks.slice(0, 5).map(task => {
                const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';
                return (
                  <div key={task.id} className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-sm">{task.title}</p>
                      {task.dueDate && (
                        <p className={`text-xs ${isOverdue ? 'text-red-600' : 'text-slate-600'}`}>
                          Due: {format(new Date(task.dueDate), 'MMM d, yyyy')}
                        </p>
                      )}
                    </div>
                    <Badge variant={
                      task.status === 'DONE' ? 'default' :
                      task.status === 'IN_PROGRESS' ? 'secondary' :
                      task.status === 'IN_REVIEW' ? 'outline' : 'secondary'
                    }>
                      {task.status.replace('_', ' ')}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {overdueTasks.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertCircle className="h-5 w-5" />
              Overdue Tasks
            </CardTitle>
            <CardDescription>These tasks require immediate attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {overdueTasks.map(task => (
                <div key={task.id} className="flex items-center justify-between bg-white p-3 rounded-lg">
                  <div>
                    <p className="text-sm">{task.title}</p>
                    <p className="text-xs text-red-600">
                      Due: {task.dueDate && format(new Date(task.dueDate), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <Badge variant="destructive">Overdue</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates across all projects</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/projects">View Projects</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activityLogs.slice(0, 8).map(log => {
              const actorUser = users.find(u => u.id === log.userId);
              return (
                <Link
                  key={log.id}
                  to={`/projects/${log.projectId}`}
                  className="flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-slate-50"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={actorUser?.avatar} />
                    <AvatarFallback>{actorUser?.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{actorUser?.name}</span> {log.action}
                    </p>
                    <p className="text-xs text-slate-600">
                      {format(new Date(log.timestamp), 'MMM d, h:mm a')}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
