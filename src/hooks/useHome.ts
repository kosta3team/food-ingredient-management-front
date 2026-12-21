import { useNavigate } from "react-router";
import { getClaims } from "../utils/auth";

export function useHome(){
    const navigate = useNavigate();

    const goHome = () => {
        const path = (() => {
        switch (getClaims()?.role){
            case "HQ":
                return "/hq/disposalstatistics";

            case "STORE":
                return "/store/sales";

            case "HQ_ADMIN":
                return "/hqadmin";

            default:
                return "/login";
            }
        })();
        navigate(path, {replace: true});
    };
    return goHome;

}