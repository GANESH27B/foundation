'use client';

import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/sidebar-nav";
import { UserNav } from "@/components/user-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { useUser, useFirestore, errorEmitter, FirestorePermissionError } from "@/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { User } from "@/lib/types";
import { doc, getDoc, writeBatch, collection, addDoc } from "firebase/firestore";
import { db } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { useToast, toast as toaster } from "@/hooks/use-toast";
import { Shield, Loader2 } from "lucide-react";


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading: userLoading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isSyncing, setIsSyncing] = useState(false);
  const { toast } = useToast();
  const pendingWrites = useLiveQuery(() => db.pending_writes.toArray(), []);

  const syncOfflineWrites = useCallback(async () => {
    if (!firestore || !pendingWrites || pendingWrites.length === 0 || isSyncing) return;

    setIsSyncing(true);
    toaster({ title: "Syncing...", description: `Syncing ${pendingWrites.length} offline record(s).` });

    const writesToDelete: number[] = [];
    const addOperations = pendingWrites.filter(w => w.operation === 'add');
    const batchOperations = pendingWrites.filter(w => w.operation !== 'add');

    // Process 'add' operations first as they cannot be batched
    for (const write of addOperations) {
      try {
        await addDoc(collection(firestore, write.path), write.data);
        writesToDelete.push(write.id!);
      } catch (error) {
        console.error("Failed to sync 'add' operation:", write, error);
        toaster({ variant: "destructive", title: "Sync Error", description: `Failed to add a record for path: ${write.path}. It will be retried.` });
      }
    }

    // Process 'set', 'update', 'delete' in a batch
    if (batchOperations.length > 0) {
      const batch = writeBatch(firestore);
      for (const write of batchOperations) {
        const docRef = doc(firestore, write.path);
        if (write.operation === 'set') batch.set(docRef, write.data, write.options);
        else if (write.operation === 'update') batch.update(docRef, write.data);
        else if (write.operation === 'delete') batch.delete(docRef);
      }

      try {
        await batch.commit();
        writesToDelete.push(...batchOperations.map(w => w.id!));
      } catch (error) {
        console.error("Error committing sync batch:", error);
        toaster({ variant: "destructive", title: "Sync Failed", description: "Some offline changes could not be saved. They will be retried." });
      }
    }

    // Clean up successfully synced writes from IndexedDB
    if (writesToDelete.length > 0) {
      await db.pending_writes.bulkDelete(writesToDelete);
      if (writesToDelete.length === pendingWrites.length) {
        toaster({ title: "Sync Complete", description: "Your data is now up-to-date." });
      } else {
        toaster({ title: "Partial Sync", description: `${writesToDelete.length} of ${pendingWrites.length} records were synced. Will retry the rest.` });
      }
    } else if (pendingWrites.length > 0) {
      toaster({ variant: "destructive", title: "Sync Failed", description: "No offline changes could be saved. Will retry on next connection." });
    }

    setIsSyncing(false);

  }, [firestore, pendingWrites, toast, isSyncing]);
  
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineWrites();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncOfflineWrites]);

  useEffect(() => {
    if (userLoading) {
      setLoading(true);
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (firestore && user && !userData) {
      const userDocRef = doc(firestore, "users", user.uid);
      getDoc(userDocRef)
        .then((docSnap) => {
          if (docSnap.exists()) {
            const userRoleData = { id: docSnap.id, ...docSnap.data() } as User;
            setUserData(userRoleData);
          } else {
             toast({
                variant: "destructive",
                title: "User Data Not Found",
                description: "Your user profile could not be loaded. Please log in again.",
             });
             router.push("/login");
          }
        })
        .catch((e) => {
           if (e.code === 'permission-denied') {
                const permissionError = new FirestorePermissionError({
                  path: userDocRef.path,
                  operation: 'get',
                });
                errorEmitter.emit('permission-error', permissionError);
            } else {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Could not fetch user data. Redirecting to login.",
                });
                router.push("/login");
            }
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (userData) {
        setLoading(false);
    } else if (!user && !userLoading) {
        router.replace('/login');
    }
  }, [user?.uid, userLoading, firestore, router, toast, userData]);

  if (loading || userLoading || !userData) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <SidebarNav role={userData.role} />
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur-sm sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
           <div className="flex items-center gap-2 md:hidden">
              <SidebarTrigger />
              <Shield className="w-8 h-8 text-primary" />
              <h1 className="text-xl font-semibold font-headline">AttendSync</h1>
           </div>
          <div className="flex items-center gap-2 ml-auto">
             {pendingWrites && pendingWrites.length > 0 && !isOnline && (
                <Badge variant="outline">{pendingWrites.length} pending sync</Badge>
             )}
             {pendingWrites && pendingWrites.length > 0 && isOnline && (
                <Button variant="outline" size="sm" onClick={syncOfflineWrites} disabled={isSyncing}>{isSyncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Sync {pendingWrites.length} items</Button>
             )}
             <Badge variant={isOnline ? 'default' : 'secondary'} className="hidden sm:flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                    {isOnline ? (
                      <>
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                      </>
                    ) : (
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-gray-400"></span>
                    )}
                </span>
                {isOnline ? "Online" : "Offline"}
             </Badge>
            <ThemeToggle />
            <UserNav />
          </div>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-0 space-y-4">
            {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
