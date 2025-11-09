"use client";

import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import axios from 'axios';
import { SelectedChapterIndexProvider } from '@/context/SelectedChapterIndexContext';
import LazyLoad from '@/components/ui/lazy-load';
import ChapterContentSkeleton from '@/components/ui/ChapterContentSkeleton';
import { SidebarProvider } from '@/@/components/ui/sidebar';

// Dynamically import components with SSR disabled for better performance
const AppHeader = dynamic(
  () => import('@/app/workspace/_components/AppHeader'),
  { ssr: false, loading: () => <div className="h-16 bg-background"></div> }
);

const ChapterListSidebar = dynamic(
  () => import('../_components/ChapterListSidebar'),
  { 
    ssr: false,
    loading: () => (
      <div className="w-96 bg-sidebar border-r border-sidebar-border h-full p-4">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-4 bg-sidebar-accent rounded w-3/4 animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }
);

const ChapterContent = dynamic(
  () => import('../_components/ChapterContent'),
  { 
    ssr: false,
    loading: () => <ChapterContentSkeleton />
  }
);

// Loading fallback component
const LoadingFallback = () => (
  <SidebarProvider>
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground text-lg">Loading course...</p>
      </div>
    </div>
  </SidebarProvider>
);

// Simple error fallback component (removed class-based ErrorBoundary to avoid conflicts)
const ErrorFallback = ({ error, retry }) => (
  <div className="flex-1 p-6 bg-background rounded-lg shadow">
    <div className="text-center py-10">
      <h3 className="text-lg font-medium text-destructive">Something went wrong</h3>
      <p className="mt-2 text-muted-foreground">
        {error || "We couldn't load the content. Please try refreshing the page."}
      </p>
      <button
        onClick={retry || (() => window.location.reload())}
        className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
      >
        Retry
      </button>
    </div>
  </div>
);

function Course() {
  const { courseID } = useParams();
  const [courseInfo, setCourseInfo] = useState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const silentRefreshData = async () => {
    try {
      if (!courseID) return;
      const { data } = await axios.get(`/api/enroll-course?courseId=${courseID}`);
      setCourseInfo(data);
    } catch (error) {
      console.error("Silent refresh failed:", error);
    }
  };

  const GetEnrolledCourseByID = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!courseID) {
        setError("Course ID not found");
        return;
      }
      
      const { data } = await axios.get(`/api/enroll-course?courseId=${courseID}`);
      console.log('Course data received:', data);
      
      // Check if the API returned an empty array or no data
      if (!data || (Array.isArray(data) && data.length === 0)) {
        setError("You are not enrolled in this course. Please enroll first from the Explore page.");
        return;
      }
      
      setCourseInfo(data);
    } catch (error) {
      console.error("Error fetching course:", error);
      if (error.response?.status === 401) {
        setError("Please sign in to access this course");
      } else if (error.response?.status === 404) {
        setError("Course not found");
      } else if (error.response?.status === 504) {
        setError("Request timed out. Please check your connection and try again.");
      } else {
        setError(error.response?.data?.error || error.message || "Failed to fetch course");
      }
    } finally {
      setLoading(false);
    }
  }, [courseID]);

  useEffect(() => {
    if (courseID) {
      GetEnrolledCourseByID();
    }
  }, [courseID, GetEnrolledCourseByID]);

  if (loading) {
    return <LoadingFallback />;
  }

  if (error) {
    return (
      <SidebarProvider>
        <div className="min-h-screen bg-background">
          <Suspense fallback={<div className="h-16 bg-background border-b border-border"></div>}>
            <AppHeader />
          </Suspense>
          <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] pt-16 px-4">
            <div className="text-center max-w-md">
              <div className="mb-6">
                <svg className="mx-auto h-16 w-16 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-3">Course Not Available</h3>
              <p className="text-muted-foreground text-lg mb-6">{error}</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button 
                  onClick={() => window.location.href = '/workspace/explore'}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                >
                  Browse Courses
                </button>
                <button 
                  onClick={() => window.location.href = '/workspace'}
                  className="px-6 py-3 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 transition-colors font-medium"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <SelectedChapterIndexProvider>
        <div className="flex flex-col h-screen bg-background overflow-hidden">
          <AppHeader />
        
        <div className="flex flex-1 overflow-hidden min-h-0">
          <ChapterListSidebar 
            courseInfo={courseInfo} 
            loading={loading} 
            error={error}
            onRefresh={GetEnrolledCourseByID}
          />
          
          <main className="flex-1 overflow-y-auto min-w-0 transition-all duration-300 ease-in-out">
            <LazyLoad threshold={0.1}>
              <Suspense fallback={
                <div className="p-6">
                  <div className="animate-pulse space-y-4">
                    <div className="h-8 bg-muted rounded w-3/4"></div>
                    <div className="h-64 bg-muted rounded-lg"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-full"></div>
                      <div className="h-4 bg-muted rounded w-5/6"></div>
                    </div>
                  </div>
                </div>
              }>
                <ChapterContent 
                  courseInfo={courseInfo} 
                  refreshData={GetEnrolledCourseByID} 
                />
              </Suspense>
            </LazyLoad>
          </main>
        </div>
        </div>
      </SelectedChapterIndexProvider>
    </SidebarProvider>
  );
}

export default Course;
