import { Outlet } from "react-router";
import { useHome } from "../hooks/useHome";
import { getClaims } from "../utils/auth";
import { useEffect } from "react";

export default function GuestOnly(){
    const goHome = useHome();
    const loggedIn = getClaims() !== null;

    useEffect(() => {
        if(loggedIn) goHome();
    }, [loggedIn, goHome])
    return loggedIn ? null : <Outlet/>;
}