import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useAuth } from '../contexts/AuthContext';
import { Task, TaskStatus, TaskPriority } from '../types';
import { format } from 'date-fns';
import { Plus, Calendar, AlertCircle } from 'lucide-react';
import { useParams } from 'react-router';
import { fetchProject } from '../api/projects';
import { createProjectTask, fetchProjectTasks, updateTask } from '../api/tasks';
import { fetchUsers } from '../api/users';
import { addProjectMember, removeProjectMember } from '../api/projects';

const statusColumns: { status: TaskStatus; title: string; color: string }[] = [
  { status: 'TODO', title: 'To Do', color: 'bg-slate-100' },
  { status: 'IN_PROGRESS', title: 'In Progress', color: 'bg-blue-100' },
  { status: 'IN_REVIEW', title: 'In Review', color: 'bg-yellow-100' },
  { status: 'DONE', title: 'Done', color: 'bg-green-100' },
];

export const TaskBoard: React.FC = () => {
  const { projectId } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: project, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => fetchProject(projectId as string),
    enabled: !!projectId,
  });
  const { data: tasksList = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['projectTasks', projectId],
    queryFn: () => fetchProjectTasks(projectId as string),
    enabled: !!projectId,
  });
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });
  const [open, setOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assigneeId: '',
    priority: 'MEDIUM' as TaskPriority,
    dueDate: '',
  });
  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');
  const [memberError, setMemberError] = useState('');

  const projectTasks = tasksList.filter(t => t.projectId === projectId);

  const createTaskMutation = useMutation({
    mutationFn: (payload: { projectId: string; task: { title: string; description?: string; assigneeId?: string | null; priority: TaskPriority; dueDate?: string | null } }) =>
      createProjectTask(payload.projectId, payload.task),
    onSuccess: (createdTask) => {
      queryClient.setQueryData(
        ['projectTasks', projectId],
        (current: Task[] = []) => [...current, createdTask]
      );
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, updates }: { taskId: string; updates: Partial<Task> }) =>
      updateTask(taskId, updates),
    onSuccess: (updatedTask) => {
      queryClient.setQueryData(
        ['projectTasks', projectId],
        (current: Task[] = []) =>
          current.map(task => (task.id === updatedTask.id ? updatedTask : task))
      );
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: (payload: { projectId: string; email: string; role: 'ADMIN' | 'MEMBER' }) =>
      addProjectMember(payload.projectId, { email: payload.email, role: payload.role }),
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['project', projectId], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setMemberError('');
    },
    onError: (error: Error) => {
      setMemberError(error.message || 'Unable to add member');
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (payload: { projectId: string; memberId: string }) =>
      removeProjectMember(payload.projectId, payload.memberId),
    onSuccess: (updatedProject) =>
      queryClient.setQueryData(['project', projectId], updatedProject),
  });

  const handleCreateTask = () => {
    if (!user || !projectId) return;
    createTaskMutation.mutate(
      {
        projectId,
        task: {
          assigneeId: newTask.assigneeId || null,
          title: newTask.title,
          description: newTask.description,
          priority: newTask.priority,
          dueDate: newTask.dueDate || null,
        },
      },
      {
        onSuccess: () => {
          setOpen(false);
          setNewTask({
            title: '',
            description: '',
            assigneeId: '',
            priority: 'MEDIUM',
            dueDate: '',
          });
        },
      }
    );
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    updateTaskMutation.mutate({
      taskId,
      updates: { status: newStatus },
    });
  };

  const handleAddMember = () => {
    if (!projectId) return;
    const trimmedEmail = memberEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      setMemberError('Email is required');
      return;
    }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!emailOk) {
      setMemberError('Enter a valid email address');
      return;
    }
    addMemberMutation.mutate(
      { projectId, email: trimmedEmail, role: memberRole },
      {
        onSuccess: () => {
          setMemberDialogOpen(false);
          setMemberEmail('');
          setMemberRole('MEMBER');
          setMemberError('');
        },
      }
    );
  };

  const handleRemoveMember = (memberId: string) => {
    if (!projectId) return;
    removeMemberMutation.mutate({ projectId, memberId });
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'CRITICAL': return 'destructive';
      case 'HIGH': return 'default';
      case 'MEDIUM': return 'secondary';
      case 'LOW': return 'outline';
    }
  };

  const projectMembers = project?.members
    .map(m => users.find(u => u.id === m.userId))
    .filter(Boolean) || [];

  const role = project?.members.find(m => m.userId === user?.id)?.role || null;

  if (projectLoading || tasksLoading) {
    return <div className="text-slate-600">Loading tasks...</div>;
  }

  if (projectError || !project) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-slate-600">Project not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2">{project.name}</h1>
          <p className="text-slate-600">{project.description}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Task
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
              <DialogDescription>
                Add a new task to {project.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Task Title</Label>
                <Input
                  id="title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="e.g., Design homepage mockup"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Task details and requirements"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="assignee">Assign To</Label>
                <Select
                  value={newTask.assigneeId}
                  onValueChange={(value) => setNewTask({ ...newTask, assigneeId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select team member" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Unassigned</SelectItem>
                    {projectMembers.map((member) => (
                      <SelectItem key={member?.id} value={member?.id || ''}>
                        {member?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={newTask.priority}
                  onValueChange={(value) => setNewTask({ ...newTask, priority: value as TaskPriority })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dueDate">Due Date</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateTask} disabled={!newTask.title}>
                Create Task
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="flex items-center justify-between gap-2 sm:flex-row">
          <div>
            <CardTitle>Team</CardTitle>
            <CardDescription>Project members and roles</CardDescription>
          </div>
          {role === 'ADMIN' && (
            <Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">Add Member</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                  <DialogTitle>Add team member</DialogTitle>
                  <DialogDescription>
                    Invite a user who already has an account.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="member-email">Email</Label>
                    <Input
                      id="member-email"
                      type="email"
                      value={memberEmail}
                      onChange={(event) => setMemberEmail(event.target.value)}
                      placeholder="member@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="member-role">Role</Label>
                    <Select
                      value={memberRole}
                      onValueChange={(value) => setMemberRole(value as 'ADMIN' | 'MEMBER')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MEMBER">Member</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {memberError && (
                    <p className="text-sm text-red-600">{memberError}</p>
                  )}
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setMemberDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddMember} disabled={!memberEmail}>
                    Add Member
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {project.members.map(member => {
              const memberUser = users.find(u => u.id === member.userId);
              const isSelf = member.userId === user?.id;
              return (
                <div key={member.userId} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={memberUser?.avatar} />
                    <AvatarFallback>{memberUser?.name?.charAt(0) ?? '?'}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">
                      {memberUser?.name ?? 'Unknown user'}
                    </p>
                    <p className="text-xs text-slate-600">{memberUser?.email ?? '—'}</p>
                  </div>
                  <Badge variant={member.role === 'ADMIN' ? 'default' : 'secondary'}>
                    {member.role}
                  </Badge>
                  {role === 'ADMIN' && !isSelf && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveMember(member.userId)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statusColumns.map(({ status, title, color }) => {
          const columnTasks = projectTasks.filter(task => task.status === status);

          return (
            <div key={status} className="flex flex-col">
              <div className={`${color} rounded-t-lg p-3 mb-2`}>
                <h3 className="font-medium">{title}</h3>
                <p className="text-sm text-slate-600">{columnTasks.length} tasks</p>
              </div>

              <div className="space-y-3 flex-1">
                {columnTasks.map(task => {
                  const assignee = users.find(u => u.id === task.assigneeId);
                  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && status !== 'DONE';

                  return (
                    <Card key={task.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 space-y-3">
                        <div>
                          <h4 className="font-medium mb-1">{task.title}</h4>
                          {task.description && (
                            <p className="text-sm text-slate-600 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant={getPriorityColor(task.priority)}>
                            {task.priority}
                          </Badge>
                          {isOverdue && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              Overdue
                            </Badge>
                          )}
                        </div>

                        {task.dueDate && (
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <Calendar className="h-4 w-4" />
                            <span>{format(new Date(task.dueDate), 'MMM d, yyyy')}</span>
                          </div>
                        )}

                        {assignee && (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={assignee.avatar} />
                              <AvatarFallback className="text-xs">
                                {assignee.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-slate-600">{assignee.name}</span>
                          </div>
                        )}

                        {status !== 'DONE' && (
                          <Select
                            value={status}
                            onValueChange={(value) => handleStatusChange(task.id, value as TaskStatus)}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {statusColumns.map(col => (
                                <SelectItem key={col.status} value={col.status}>
                                  {col.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}

                {columnTasks.length === 0 && (
                  <div className="border-2 border-dashed rounded-lg p-8 text-center text-slate-400">
                    No tasks
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
