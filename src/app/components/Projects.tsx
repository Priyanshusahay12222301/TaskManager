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
import { Progress } from './ui/progress';
import { useAuth } from '../contexts/AuthContext';
import { Project, ProjectStatus } from '../types';
import { format } from 'date-fns';
import { Plus, Calendar, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { createProject, fetchProjects } from '../api/projects';
import { fetchTasks } from '../api/tasks';
import { fetchUsers } from '../api/users';

export const Projects: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: projects = [], isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: fetchTasks,
  });
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });
  const [open, setOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    status: 'ACTIVE' as ProjectStatus,
    deadline: '',
  });

  const createProjectMutation = useMutation({
    mutationFn: createProject,
    onSuccess: (createdProject) => {
      queryClient.setQueryData(['projects'], (current: Project[] = []) => [
        ...current,
        createdProject,
      ]);
    },
  });

  const getProjectProgress = (projectId: string) => {
    const projectTasks = tasks.filter(t => t.projectId === projectId);
    if (projectTasks.length === 0) return 0;
    const doneTasks = projectTasks.filter(t => t.status === 'DONE').length;
    return Math.round((doneTasks / projectTasks.length) * 100);
  };

  const handleCreateProject = () => {
    if (!user) return;
    createProjectMutation.mutate(
      {
        name: newProject.name,
        description: newProject.description,
        status: newProject.status,
        deadline: newProject.deadline,
      },
      {
        onSuccess: () => {
          setOpen(false);
          setNewProject({
            name: '',
            description: '',
            status: 'ACTIVE',
            deadline: '',
          });
        },
      }
    );
  };

  const getStatusColor = (status: ProjectStatus) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-500';
      case 'ON_HOLD': return 'bg-yellow-500';
      case 'COMPLETED': return 'bg-blue-500';
      case 'ARCHIVED': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const userProjects = projects.filter(p =>
    p.members.some(m => m.userId === user?.id)
  );

  if (isLoading) {
    return <div className="text-slate-600">Loading projects...</div>;
  }

  if (error) {
    return <div className="text-red-600">Failed to load projects.</div>;
  }

  const openProject = (projectId: string) => {
    navigate(`/projects/${projectId}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2">Projects</h1>
          <p className="text-slate-600">Manage and track your team projects</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
              <DialogDescription>
                Set up a new project to organize your team's tasks
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Project Name</Label>
                <Input
                  id="name"
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  placeholder="e.g., Website Redesign"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  placeholder="Brief description of the project"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={newProject.status}
                  onValueChange={(value) => setNewProject({ ...newProject, status: value as ProjectStatus })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="ON_HOLD">On Hold</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input
                  id="deadline"
                  type="date"
                  value={newProject.deadline}
                  onChange={(e) => setNewProject({ ...newProject, deadline: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateProject}
                disabled={!newProject.name || !newProject.deadline}
              >
                Create Project
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {userProjects.map(project => {
          const progress = getProjectProgress(project.id);
          const projectTasks = tasks.filter(t => t.projectId === project.id);
          const role = project.members.find(m => m.userId === user?.id)?.role || null;
          const projectMembers = project.members
            .map(m => users.find(u => u.id === m.userId))
            .filter(Boolean);

          return (
            <Card
              key={project.id}
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => openProject(project.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openProject(project.id);
                }
              }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="mb-2">
                      <Link to={`/projects/${project.id}`} className="hover:underline">
                        {project.name}
                      </Link>
                    </CardTitle>
                    <CardDescription className="line-clamp-2">
                      {project.description}
                    </CardDescription>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${getStatusColor(project.status)}`} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Calendar className="h-4 w-4" />
                    <span>Due {format(new Date(project.deadline), 'MMM d')}</span>
                  </div>
                  <Badge variant="outline">
                    {project.status.replace('_', ' ')}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-slate-600" />
                    <div className="flex -space-x-2">
                      {projectMembers.slice(0, 3).map((member) => (
                        <Avatar key={member?.id} className="h-6 w-6 border-2 border-white">
                          <AvatarImage src={member?.avatar} />
                          <AvatarFallback className="text-xs">
                            {member?.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                      {projectMembers.length > 3 && (
                        <div className="h-6 w-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-xs">
                          +{projectMembers.length - 3}
                        </div>
                      )}
                    </div>
                  </div>
                  {role && (
                    <Badge asChild variant={role === 'ADMIN' ? 'default' : 'secondary'}>
                      <Link
                        to={`/projects/${project.id}`}
                        className="cursor-pointer"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {role}
                      </Link>
                    </Badge>
                  )}
                </div>

                <div className="text-sm text-slate-600">
                  {projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'}
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    event.stopPropagation();
                    openProject(project.id);
                  }}
                >
                  Open Project
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {userProjects.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-slate-600 mb-4">No projects yet</p>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Project
          </Button>
        </Card>
      )}
    </div>
  );
};
