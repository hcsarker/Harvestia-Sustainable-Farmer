import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, ThumbsUp, Send, Users } from 'lucide-react';

interface Reply {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

interface ForumPost {
  id: string;
  author: string;
  title: string;
  content: string;
  tag: string;
  likes: number;
  createdAt: string;
  replies: Reply[];
}

const STORAGE_KEY = 'harvestia_community_posts_v1';

const INITIAL_POSTS: ForumPost[] = [
  {
    id: 'post-1',
    author: 'রহিম উদ্দিন (কৃষক, বগুড়া)',
    title: 'বোরো ধানে পাতা পোড়া রোগ হলে জৈবভাবে কী করা যায়?',
    content: 'আমার ধানের জমির কিছু পাতা আগা থেকে শুকিয়ে যাচ্ছে। রাসায়নিক ছাড়া প্রাথমিক কী ব্যবস্থা নেওয়া যায়?',
    tag: 'ধান চাষ',
    likes: 12,
    createdAt: '২ ঘণ্টা আগে',
    replies: [
      {
        id: 'rep-1',
        author: 'ড. করিম (কৃষি পরামর্শক)',
        content: 'জমির অতিরিক্ত পানি সরিয়ে ফেলুন এবং ইউরিয়া সার আপাতত বন্ধ রাখুন। ট্রাইকোডার্মা বা নিম তেল স্প্রে করতে পারেন।',
        createdAt: '১ ঘণ্টা আগে',
      },
    ],
  },
  {
    id: 'post-2',
    author: 'সুমাইয়া আক্তার (শিক্ষার্থী)',
    title: 'মালচিং পেপার ব্যবহারে সেচের পানি কতটা সাশ্রয় হয়?',
    content: 'টমেটো চাষে মালচিং ব্যবহার করে আমরা প্রায় ৪০% পানি সাশ্রয় করতে পেরেছি। অন্যদের অভিজ্ঞতা কেমন?',
    tag: 'টেকসই কৃষি',
    likes: 8,
    createdAt: 'গতকাল',
    replies: [],
  },
];

export default function CommunityForum() {
  const [posts, setPosts] = useState<ForumPost[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as ForumPost[]) : INITIAL_POSTS;
    } catch {
      return INITIAL_POSTS;
    }
  });

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('সাধারণ');
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch {
      // ignore storage quota errors
    }
  }, [posts]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const newPost: ForumPost = {
      id: `post-${Date.now()}`,
      author: 'আপনি (Harvestia সদস্য)',
      title: title.trim(),
      content: content.trim(),
      tag: tag.trim() || 'সাধারণ',
      likes: 0,
      createdAt: 'এইমাত্র',
      replies: [],
    };
    setPosts([newPost, ...posts]);
    setTitle('');
    setContent('');
  };

  const handleLike = (postId: string) => {
    setPosts(posts.map((p) => (p.id === postId ? { ...p, likes: p.likes + 1 } : p)));
  };

  const handleReply = (postId: string) => {
    const text = (replyText[postId] || '').trim();
    if (!text) return;
    setPosts(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: `rep-${Date.now()}`,
                  author: 'আপনি',
                  content: text,
                  createdAt: 'এইমাত্র',
                },
              ],
            }
          : p
      )
    );
    setReplyText({ ...replyText, [postId]: '' });
  };

  return (
    <div className="container mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <Users className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">কৃষক কমিউনিটি ফোরাম (Farmer Forum)</h1>
          <p className="text-sm text-muted-foreground">
            আপনার চাষাবাদের অভিজ্ঞতা, সমস্যা ও প্রশ্ন শেয়ার করুন এবং অন্যদের সাহায্য নিন
          </p>
        </div>
      </div>

      {/* Create Post */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">নতুন প্রশ্ন বা অভিজ্ঞতা লিখুন</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreatePost} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="শিরোনাম (যেমন: আলুর মড়ক রোগ)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sm:col-span-2"
              />
              <Input
                placeholder="বিষয়/ট্যাগ (যেমন: আলু, সেচ)"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>
            <Textarea
              placeholder="বিস্তারিত লিখুন..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
            />
            <Button type="submit" disabled={!title.trim() || !content.trim()}>
              <Send className="h-4 w-4 mr-2" /> পোস্ট করুন
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Posts List */}
      <div className="space-y-4">
        {posts.map((post) => (
          <Card key={post.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{post.title}</CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    {post.author} • {post.createdAt}
                  </CardDescription>
                </div>
                <Badge variant="secondary">{post.tag}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-foreground/90 leading-relaxed">{post.content}</p>

              <div className="flex items-center gap-4 border-t pt-3">
                <Button variant="ghost" size="sm" onClick={() => handleLike(post.id)} className="h-8 px-2.5">
                  <ThumbsUp className="h-4 w-4 mr-1.5" /> {post.likes}
                </Button>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <MessageSquare className="h-4 w-4" /> {post.replies.length}টি উত্তর
                </span>
              </div>

              {post.replies.length > 0 && (
                <div className="space-y-2 pl-3 border-l-2 border-primary/20">
                  {post.replies.map((rep) => (
                    <div key={rep.id} className="rounded-md bg-muted/50 p-2.5 text-xs space-y-1">
                      <div className="font-medium text-foreground">
                        {rep.author} <span className="text-muted-foreground font-normal">• {rep.createdAt}</span>
                      </div>
                      <p className="text-muted-foreground">{rep.content}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  placeholder="আপনার উত্তর লিখুন..."
                  value={replyText[post.id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [post.id]: e.target.value })}
                  className="h-9 text-sm"
                />
                <Button size="sm" variant="outline" onClick={() => handleReply(post.id)}>
                  উত্তর দিন
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
